import { io } from 'socket.io-client';

const SOCKET_URL =
    import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.PROD ? window.location.origin : 'http://localhost:5000');

export const createSocket = (accessToken) => {
    return io(SOCKET_URL, {
        autoConnect: false,

        auth: {
            token: accessToken
        },

        reconnection: true,

        reconnectionAttempts: 5,

        reconnectionDelay: 1000,

        reconnectionDelayMax: 5000,

        timeout: 10000
    });
};