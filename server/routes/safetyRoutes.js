const express = require('express');
const { z } = require('zod');
const { rateLimit } = require('express-rate-limit');
const { protect } = require('../middleware/authMiddleware');
const { requireActiveMembership, LocationError } = require('../services/locationService');
const { Separation, Sos, Waypoint } = require('../models/rideSafety');
const router = express.Router({ mergeParams: true });
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);
const coordinates = { latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180) };
const sosSchema = z.object({ eventId: z.string().uuid(), message: z.string().trim().max(300).default(''),
    requestedAt: z.string().datetime({ offset: true }), location: z.object({ ...coordinates,
        accuracy: z.number().finite().min(0), recordedAt: z.string().datetime({ offset: true }) }).nullable().default(null) });
const pointSchema = z.object({ ...coordinates, title: z.string().trim().min(1).max(100), kind: z.enum(['checkpoint', 'meetup']) });
const wrap = handler => async (req, res) => {
    try { await handler(req, res); }
    catch (error) {
        const status = error instanceof LocationError ? error.statusCode : error instanceof z.ZodError ? 400 : 500;
        if (status === 500) console.error('Safety API:', error.message);
        res.status(status).json({ success: false, message: status === 500 ? 'Safety service unavailable' : status === 400 ? 'Invalid request' : error.message });
    }
};
const fail = (message, status) => { throw new LocationError(message, status); };
router.use(protect);
router.use(async (req, res, next) => {
    try {
        if (!objectId.safeParse(req.params.rideId).success) return res.status(400).json({ success: false, message: 'Invalid ride ID' });
        req.membership = await requireActiveMembership(req.params.rideId, req.user._id);
        next();
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : 'Safety service unavailable' });
    }
});
router.get('/', wrap(async (req, res) => {
    const rideId = req.params.rideId;
    const [separations, alerts, waypoints] = await Promise.all([
        Separation.find({ rideId }).populate('userId', 'name').lean(),
        Sos.find({ rideId, resolvedAt: null }).sort({ createdAt: -1 }).limit(100).populate('userId', 'name').lean(),
        Waypoint.find({ rideId }).sort({ createdAt: 1 }).limit(100).lean()
    ]);
    res.json({ success: true, separations, alerts, waypoints, observedAt: new Date() });
}));
const mutationLimiter = rateLimit({ windowMs: 60000, limit: 60, standardHeaders: true, legacyHeaders: false });
router.use(mutationLimiter);
router.post('/sos', wrap(async (req, res) => {
    const data = sosSchema.parse(req.body);
    const requestedAt = new Date(data.requestedAt);
    if (requestedAt.getTime() > Date.now() + 30000) fail('SOS timestamp is in the future', 400);
    if (data.location && new Date(data.location.recordedAt).getTime() > Date.now() + 30000) fail('Invalid location timestamp', 400);
    const filter = { rideId: req.params.rideId, userId: req.user._id, eventId: data.eventId };
    let alert;
    try { alert = await Sos.findOneAndUpdate(filter, { $setOnInsert: { ...filter, ...data } }, { upsert: true, new: true, setDefaultsOnInsert: true }); }
    catch (error) { if (error.code !== 11000) throw error; alert = await Sos.findOne(filter); }
    res.json({ success: true, alert });
}));
router.patch('/sos/:id/ack', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const alert = await Sos.findOneAndUpdate({ _id: id, rideId: req.params.rideId, resolvedAt: null, userId: { $ne: req.user._id } },
        { $addToSet: { acknowledgedBy: req.user._id } }, { new: true });
    if (!alert) fail('Open SOS from another rider not found', 404);
    res.json({ success: true, alert });
}));
router.patch('/sos/:id/resolve', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const filter = { _id: id, rideId: req.params.rideId, resolvedAt: null };
    if (req.membership.role !== 'leader') filter.userId = req.user._id;
    const alert = await Sos.findOneAndUpdate(filter, { $set: { resolvedAt: new Date(), resolvedBy: req.user._id } }, { new: true });
    if (!alert) fail('Open SOS not found or resolution forbidden', 404);
    res.json({ success: true, alert });
}));
router.post('/waypoints', wrap(async (req, res) => {
    if (req.membership.role !== 'leader') fail('Only the ride leader can create waypoints', 403);
    const data = pointSchema.parse(req.body);
    if (await Waypoint.countDocuments({ rideId: req.params.rideId }) >= 100) fail('Waypoint limit reached', 409);
    const waypoint = await Waypoint.create({ ...data, rideId: req.params.rideId, createdBy: req.user._id });
    res.status(201).json({ success: true, waypoint });
}));
router.patch('/waypoints/:id/reached', wrap(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const waypoint = await Waypoint.findOneAndUpdate({ _id: id, rideId: req.params.rideId }, { $addToSet: { reachedBy: req.user._id } }, { new: true });
    if (!waypoint) fail('Waypoint not found', 404);
    res.json({ success: true, waypoint });
}));
module.exports = router;
