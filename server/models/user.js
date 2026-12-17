const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 60
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        passwordHash: {
            type: String,
            required: true,
            select: false
        },

        phone: {
            type: String,
            default: ''
        },

        profilePhoto: {
            type: String,
            default: ''
        },

        motorcycle: {
            brand: {
                type: String,
                default: ''
            },

            model: {
                type: String,
                default: ''
            }
        },

        emergencyContact: {
            name: {
                type: String,
                default: ''
            },

            phone: {
                type: String,
                default: ''
            }
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model('User', userSchema);

module.exports = User;