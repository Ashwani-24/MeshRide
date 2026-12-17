const mongoose = require('mongoose');

const Session = require('../models/session');

const {
    generateRefreshToken,
    hashRefreshToken,
    generateFamilyId
} = require('../utils/refreshToken');

const SESSION_DURATION =
    7 * 24 * 60 * 60 * 1000;

const createSession = async (user, req) => {
    const refreshToken = generateRefreshToken();

    const session = await Session.create({
        userId: user._id,

        familyId: generateFamilyId(),

        refreshTokenHash: hashRefreshToken(
            refreshToken
        ),

        deviceInfo: req.get('user-agent') || '',

        ipAddress: req.ip || '',

        expiresAt: new Date(
            Date.now() + SESSION_DURATION
        )
    });

    return {
        session,
        refreshToken
    };
};

const rotateSession = async (refreshToken) => {
    const tokenHash = hashRefreshToken(
        refreshToken
    );

    return mongoose.connection.transaction(
        async (transaction) => {
            const existingSession = await Session
                .findOne({
                    refreshTokenHash: tokenHash
                })
                .session(transaction);

            if (!existingSession) {
                return {
                    status: 'invalid'
                };
            }

            const now = new Date();

            if (existingSession.expiresAt <= now) {
                return {
                    status: 'expired'
                };
            }

            if (existingSession.revokedAt) {
                await Session.updateMany(
                    {
                        familyId: existingSession.familyId
                    },
                    {
                        $set: {
                            revokedAt: now
                        }
                    },
                    {
                        session: transaction
                    }
                );

                return {
                    status: 'reused'
                };
            }

            const newRefreshToken =
                generateRefreshToken();

            const replacementId =
                new mongoose.Types.ObjectId();

            const result = await Session.updateOne(
                {
                    _id: existingSession._id,
                    revokedAt: null,
                    expiresAt: {
                        $gt: now
                    }
                },
                {
                    $set: {
                        revokedAt: now,
                        replacedBy: replacementId,
                        lastUsedAt: now
                    }
                },
                {
                    session: transaction
                }
            );

            if (result.modifiedCount !== 1) {
                return {
                    status: 'invalid'
                };
            }

            const [newSession] = await Session.create(
                [
                    {
                        _id: replacementId,

                        userId: existingSession.userId,

                        familyId: existingSession.familyId,

                        refreshTokenHash: hashRefreshToken(
                            newRefreshToken
                        ),

                        deviceInfo: existingSession.deviceInfo,

                        ipAddress: existingSession.ipAddress,

                        expiresAt: existingSession.expiresAt
                    }
                ],
                {
                    session: transaction
                }
            );

            return {
                status: 'success',
                session: newSession,
                refreshToken: newRefreshToken
            };
        }
    );
};

const revokeSessionFamily = async (familyId) => {
    await mongoose.connection.transaction(
        async (transaction) => {
            await Session.updateMany(
                {
                    familyId
                },
                {
                    $set: {
                        revokedAt: new Date()
                    }
                },
                {
                    session: transaction
                }
            );
        }
    );
};

module.exports = {
    createSession,
    rotateSession,
    revokeSessionFamily
};