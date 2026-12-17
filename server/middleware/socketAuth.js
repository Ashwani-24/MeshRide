const jwt = require('jsonwebtoken');

const User = require('../models/user');
const Session = require('../models/session');

const verifySocketToken = async (token) => {
    if (
        typeof token !== 'string' ||
        !token
    ) {
        throw new Error('Authentication required');
    }

    const decoded = jwt.verify(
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
        !decoded.sub ||
        !decoded.sid
    ) {
        throw new Error('Invalid access token');
    }

    const activeSession = await Session.exists({
        userId: decoded.sub,
        familyId: decoded.sid,
        revokedAt: null,

        expiresAt: {
            $gt: new Date()
        }
    });

    if (!activeSession) {
        throw new Error('Session expired or revoked');
    }

    const user = await User.findById(
        decoded.sub
    ).select('_id name isActive');

    if (!user || !user.isActive) {
        throw new Error('User not found');
    }

    return {
        userId: user._id.toString(),
        name: user.name,
        expiresAt: decoded.exp * 1000
    };
};

const socketAuth = async (socket, next) => {
    try {
        const token =
            socket.handshake.auth?.token;

        const identity =
            await verifySocketToken(token);

        socket.data.identity = identity;

        next();

    } catch {
        next(
            new Error('Authentication failed')
        );
    }
};

module.exports = {
    socketAuth,
    verifySocketToken
};