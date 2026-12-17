const {
    createSession
} = require('../services/sessionService');

const {
    setRefreshCookie
} = require('../utils/authCookie');
const bcrypt = require('bcryptjs');

const User = require('../models/user');

const {
    registerSchema,
    loginSchema
} = require('../validators/authValidator');

const {
    generateAccessToken
} = require('../utils/generateToken');

const registerUser = async (req, res) => {
    try {
        const validation = registerSchema.safeParse(
            req.body
        );

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',

                errors: validation.error.issues.map(
                    (issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message
                    })
                )
            });
        }

        const {
            name,
            email,
            password
        } = validation.data;

        const existingUser = await User.findOne({
            email
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        const passwordHash = await bcrypt.hash(
            password,
            12
        );

        const user = await User.create({
            name,
            email,
            passwordHash
        });

        return res.status(201).json({
            success: true,
            message: 'Registration successful',

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        console.error(
            'Registration error:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(
            req.body
        );

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid login data'
            });
        }

        const {
            email,
            password
        } = validation.data;

        const user = await User.findOne({
            email
        }).select('+passwordHash');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const passwordMatched = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatched) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Account is inactive'
            });
        }

        const {
            session,
            refreshToken
        } = await createSession(user, req);

        const accessToken = generateAccessToken(
            user._id,
            session.familyId
        );

        setRefreshCookie(
            res,
            refreshToken
        );

        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,

            message: 'Login successful',

            accessToken,

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(
            'Login error:',
            error.message
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,

        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone,
            motorcycle: req.user.motorcycle,
            emergencyContact: req.user.emergencyContact
        }
    });
};

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser
};