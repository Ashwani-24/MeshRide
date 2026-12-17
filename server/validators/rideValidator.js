const { z } = require('zod');

const createRideSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, 'Ride title is too short')
        .max(100),

    description: z
        .string()
        .trim()
        .max(500)
        .optional()
        .default(''),

    startLocation: z
        .string()
        .trim()
        .min(2, 'Starting location is required')
        .max(150),

    destination: z
        .string()
        .trim()
        .min(2, 'Destination is required')
        .max(150),

    scheduledAt: z
        .string()
        .datetime({ offset: true })
        .optional(),

    maxMembers: z
        .number()
        .int()
        .min(2)
        .max(50)
        .optional()
        .default(20)
});

const joinRideSchema = z.object({
    joinCode: z
        .string()
        .trim()
        .toUpperCase()
        .regex(
            /^MR[A-HJ-NP-Z2-9]{6}$/,
            'Invalid ride joining code'
        )
});

module.exports = {
    createRideSchema,
    joinRideSchema
};