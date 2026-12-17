const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ''
        },

        leaderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },

        joinCode: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },

        startLocation: {
            name: {
                type: String,
                required: true,
                trim: true
            }
        },

        destination: {
            name: {
                type: String,
                required: true,
                trim: true
            }
        },

        status: {
            type: String,
            enum: [
                'planned',
                'active',
                'completed',
                'cancelled'
            ],
            default: 'planned',
            index: true
        },

        scheduledAt: {
            type: Date,
            default: null
        },

        startedAt: {
            type: Date,
            default: null
        },

        completedAt: {
            type: Date,
            default: null
        },

        maxMembers: {
            type: Number,
            default: 20,
            min: 2,
            max: 50
        },

        memberCount: {
            type: Number,
            default: 1,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

const Ride = mongoose.model(
    'Ride',
    rideSchema
);

module.exports = Ride;