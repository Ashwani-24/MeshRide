const express = require('express');

const {
    rateLimit
} = require('express-rate-limit');

const {
    registerUser,
    loginUser,
    getCurrentUser
} = require('../controllers/authController');

const {
    refreshAccessToken,
    logoutUser
} = require('../controllers/sessionController');

const {
    protect
} = require('../middleware/authMiddleware');

const router = express.Router();

const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many registration attempts'
    }
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many login attempts'
    }
});

const refreshLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: 'Too many refresh attempts'
    }
});

const verifyOrigin = (req, res, next) => {
    const origin = req.get('origin');

    if (
        origin &&
        origin !== process.env.CLIENT_URL
    ) {
        return res.status(403).json({
            success: false,
            message: 'Request origin not allowed'
        });
    }

    return next();
};

router.post(
    '/register',
    registrationLimiter,
    registerUser
);

router.post(
    '/login',
    verifyOrigin,
    loginLimiter,
    loginUser
);

router.post(
    '/refresh',
    verifyOrigin,
    refreshLimiter,
    refreshAccessToken
);

router.post(
    '/logout',
    verifyOrigin,
    logoutUser
);

router.get(
    '/me',
    protect,
    getCurrentUser
);

module.exports = router;