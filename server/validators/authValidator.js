const { z } = require('zod');

const passwordSchema = z
    .string()
    .min(8, 'Password must contain at least 8 characters')
    .refine(
        (password) => Buffer.byteLength(password, 'utf8') <= 72,
        'Password must not exceed 72 UTF-8 bytes'
    );

const registerSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, 'Name is too short')
        .max(60, 'Name is too long'),

    email: z
        .string()
        .trim()
        .email('Enter a valid email address')
        .max(254)
        .toLowerCase(),

    password: passwordSchema
});

const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email('Enter a valid email address')
        .max(254)
        .toLowerCase(),

    password: passwordSchema
});

module.exports = {
    registerSchema,
    loginSchema
};