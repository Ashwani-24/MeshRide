const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/user');
const Session = require('../models/session');

const protect = async (req, res, next) => {
    const authorization =
        req.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith('Bearer ')
    ) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }

    const token = authorization
        .slice(7)
        .trim();

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_ACCESS_SECRET,
            {
                algorithms: ['HS256'],
                issuer: 'meshride',
                audience: 'meshride-api'
            }
        );

        if (
            decoded.type !== 'access' ||
            !mongoose.isValidObjectId(decoded.sub) ||
            typeof decoded.sid !== 'string'
        ) {
            return res.status(401).json({
                success: false,
                message: 'Invalid access token'
            });
        }

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired access token'
        });
    }

    try {
        const activeSession = await Session.exists({
            familyId: decoded.sid,

            userId: decoded.sub,

            revokedAt: null,

            expiresAt: {
                $gt: new Date()
            }
        });

        if (!activeSession) {
            return res.status(401).json({
                success: false,
                message: 'Session expired or revoked'
            });
        }

        const user = await User.findById(
            decoded.sub
        );

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'User is unavailable'
            });
        }

        req.user = user;
        req.sessionFamilyId = decoded.sid;

        return next();

    } catch (error) {
        console.error(
            'Authentication error:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Authentication service unavailable'
        });
    }
};

module.exports = {
    protect
};