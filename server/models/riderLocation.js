const mongoose = require('mongoose');

const riderLocationSchema = new mongoose.Schema(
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
            required: true
        },

        latitude: {
            type: Number,
            required: true,
            min: -90,
            max: 90
        },

        longitude: {
            type: Number,
            required: true,
            min: -180,
            max: 180
        },

        accuracy: {
            type: Number,
            required: true,
            min: 0
        },

        speed: {
            type: Number,
            default: null,
            min: 0
        },

        heading: {
            type: Number,
            default: null,
            min: 0,
            max: 360
        },

        recordedAt: {
            type: Date,
            required: true
        },

        receivedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

riderLocationSchema.index(
    {
        rideId: 1,
        userId: 1
    },
    {
        unique: true
    }
);

// Retain latest position for seven days after the last successful upload.
riderLocationSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

const RiderLocation = mongoose.model(
    'RiderLocation',
    riderLocationSchema
);

module.exports = RiderLocation;