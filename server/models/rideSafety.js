const mongoose = require('mongoose');
const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model, required: true });
const coordinate = {
    latitude: { type: Number, min: -90, max: 90, required: true },
    longitude: { type: Number, min: -180, max: 180, required: true }
};
const separation = new Schema({
    rideId: ref('Ride'), userId: ref('User'),
    active: { type: Boolean, default: false },
    status: { type: String, enum: ['uncertain', 'within', 'monitoring', 'separated'], default: 'uncertain' },
    distanceKm: { type: Number, default: null },
    pendingSince: Date, lastEvidenceAt: Date, lastPair: String, activeSince: Date, resolvedAt: Date
}, { timestamps: true });
separation.index({ rideId: 1, userId: 1 }, { unique: true });
const sosLocation = new Schema({ ...coordinate, accuracy: Number, recordedAt: Date }, { _id: false });
const sos = new Schema({
    rideId: ref('Ride'), userId: ref('User'), eventId: { type: String, required: true },
    message: { type: String, maxlength: 300, default: '' },
    location: { type: sosLocation, default: null },
    requestedAt: { type: Date, required: true },
    acknowledgedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    resolvedAt: { type: Date, default: null }, resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
sos.index({ rideId: 1, userId: 1, eventId: 1 }, { unique: true });
const waypoint = new Schema({
    rideId: ref('Ride'), createdBy: ref('User'),
    title: { type: String, required: true, trim: true, maxlength: 100 },
    kind: { type: String, enum: ['checkpoint', 'meetup'], required: true },
    ...coordinate,
    reachedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });
waypoint.index({ rideId: 1, createdAt: 1 });
module.exports = {
    Separation: mongoose.model('Separation', separation),
    Sos: mongoose.model('Sos', sos),
    Waypoint: mongoose.model('Waypoint', waypoint)
};
