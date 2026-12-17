const refreshCookieOptions = () => {
    return {
        httpOnly: true,

        secure: process.env.NODE_ENV === 'production',

        sameSite: 'strict',

        path: '/api/v1/auth',

        maxAge: 7 * 24 * 60 * 60 * 1000
    };
};

const setRefreshCookie = (res, token) => {
    res.cookie(
        'meshride_refresh',
        token,
        refreshCookieOptions()
    );
};

const clearRefreshCookie = (res) => {
    const options = refreshCookieOptions();

    delete options.maxAge;

    res.clearCookie(
        'meshride_refresh',
        options
    );
};

module.exports = {
    setRefreshCookie,
    clearRefreshCookie
};