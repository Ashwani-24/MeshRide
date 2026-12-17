const mongoose = require('mongoose');

const rideMemberSchema = new mongoose.Schema(
    {
        rideId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Ride',
            required: true,
            index: true
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },

        role: {
            type: String,
            enum: [
                'leader',
                'member'
            ],
            default: 'member'
        },

        joinedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

rideMemberSchema.index(
    {
        rideId: 1,
        userId: 1
    },
    {
        unique: true
    }
);

const RideMember = mongoose.model(
    'RideMember',
    rideMemberSchema
);

module.exports = RideMember;