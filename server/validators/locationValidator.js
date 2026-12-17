const { z } = require('zod');

const rideIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    'Invalid ride ID'
);

const joinRoomSchema = z.object({
    rideId: rideIdSchema
});

const locationUpdateSchema = z.object({
    rideId: rideIdSchema,

    latitude: z
        .number()
        .finite()
        .min(-90)
        .max(90),

    longitude: z
        .number()
        .finite()
        .min(-180)
        .max(180),

    accuracy: z
        .number()
        .finite()
        .min(0),

    speed: z
        .number()
        .finite()
        .min(0)
        .nullable()
        .optional(),

    heading: z
        .number()
        .finite()
        .min(0)
        .max(360)
        .nullable()
        .optional(),

    timestamp: z
        .string()
        .datetime({ offset: true })
});

module.exports = {
    joinRoomSchema,
    locationUpdateSchema
};