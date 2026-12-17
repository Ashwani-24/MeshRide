const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },

        refreshTokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false
        },

        familyId: {
            type: String,
            required: true,
            index: true
        },

        deviceInfo: {
            type: String,
            default: ''
        },

        ipAddress: {
            type: String,
            default: ''
        },

        expiresAt: {
            type: Date,
            required: true
        },

        revokedAt: {
            type: Date,
            default: null
        },

        replacedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Session',
            default: null
        },

        lastUsedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

sessionSchema.index(
    {
        expiresAt: 1
    },
    {
        expireAfterSeconds: 0
    }
);

const Session = mongoose.model(
    'Session',
    sessionSchema
);

module.exports = Session;