const jwt = require('jsonwebtoken');

const generateAccessToken = (userId, familyId) => {
    return jwt.sign(
        {
            sub: userId.toString(),
            sid: familyId,
            type: 'access'
        },
        process.env.JWT_ACCESS_SECRET,
        {
            algorithm: 'HS256',
            expiresIn: '15m',
            issuer: 'meshride',
            audience: 'meshride-api'
        }
    );
};

module.exports = {
    generateAccessToken
};