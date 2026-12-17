const express = require('express');

const {
    rateLimit
} = require('express-rate-limit');

const {
    protect
} = require('../middleware/authMiddleware');

const {
    createRide,
    joinRide,
    getMyRides,
    getRideDetails,
    getRideMembers,
    startRide,
    completeRide,
    cancelRide
} = require('../controllers/rideController');

const router = express.Router();

router.use(protect);

const createRideLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,

    limit: 20,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many ride creation attempts'
    }
});

const joinRideLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,

    limit: 30,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many joining attempts'
    }
});

router.post(
    '/',
    createRideLimiter,
    createRide
);

router.post(
    '/join',
    joinRideLimiter,
    joinRide
);

router.get(
    '/my',
    getMyRides
);

router.get(
    '/:rideId',
    getRideDetails
);

router.get(
    '/:rideId/members',
    getRideMembers
);

router.patch(
    '/:rideId/start',
    startRide
);

router.patch(
    '/:rideId/complete',
    completeRide
);

router.patch(
    '/:rideId/cancel',
    cancelRide
);

module.exports = router;