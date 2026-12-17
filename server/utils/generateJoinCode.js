const crypto = require('crypto');

const generateJoinCode = () => {
    const characters =
        'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    let code = 'MR';

    for (let i = 0; i < 6; i++) {
        const index = crypto.randomInt(
            0,
            characters.length
        );

        code += characters[index];
    }

    return code;
};

module.exports = {
    generateJoinCode
};