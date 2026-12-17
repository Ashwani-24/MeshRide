const User = require('../models/user');
const Session = require('../models/session');

const {
    generateAccessToken
} = require('../utils/generateToken');

const {
    hashRefreshToken
} = require('../utils/refreshToken');

const {
    setRefreshCookie,
    clearRefreshCookie
} = require('../utils/authCookie');

const {
    rotateSession,
    revokeSessionFamily
} = require('../services/sessionService');

const refreshAccessToken = async (req, res) => {
    try {
        const refreshToken =
            req.cookies.meshride_refresh;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: 'Refresh token missing'
            });
        }

        const result = await rotateSession(
            refreshToken
        );

        if (result.status !== 'success') {
            clearRefreshCookie(res);

            return res.status(401).json({
                success: false,
                message: 'Session expired or revoked. Login again.'
            });
        }

        const user = await User.findById(
            result.session.userId
        );

        if (!user || !user.isActive) {
            await revokeSessionFamily(
                result.session.familyId
            );

            clearRefreshCookie(res);

            return res.status(401).json({
                success: false,
                message: 'User is unavailable'
            });
        }

        const accessToken = generateAccessToken(
            user._id,
            result.session.familyId
        );

        setRefreshCookie(
            res,
            result.refreshToken
        );

        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,

            message: 'Token refreshed successfully',

            accessToken,

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(
            'Refresh error:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Session refresh failed'
        });
    }
};

const logoutUser = async (req, res) => {
    try {
        const refreshToken =
            req.cookies.meshride_refresh;

        if (refreshToken) {
            const tokenHash = hashRefreshToken(
                refreshToken
            );

            const session = await Session.findOne({
                refreshTokenHash: tokenHash
            });

            if (session) {
                await revokeSessionFamily(
                    session.familyId
                );
            }
        }

        clearRefreshCookie(res);

        return res.status(200).json({
            success: true,
            message: 'Logout successful'
        });

    } catch (error) {
        console.error(
            'Logout error:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Logout failed. Please try again.'
        });
    }
};

module.exports = {
    refreshAccessToken,
    logoutUser
};