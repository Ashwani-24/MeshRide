const { Server } = require('socket.io');

const {
    socketAuth,
    verifySocketToken
} = require('../middleware/socketAuth');

const registerRideEvents = require(
    './rideSocket'
);

const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL,

            methods: ['GET', 'POST'],

            credentials: true
        },

        maxHttpBufferSize: 10000,

        allowRequest: (req, callback) => {
            const origin = req.headers.origin;

            const allowed =
                !origin ||
                origin === process.env.CLIENT_URL;

            callback(null, allowed);
        }
    });

    io.use(socketAuth);

    io.on('connection', (socket) => {
        console.log(
            'Rider socket connected:',
            socket.id
        );

        const remainingTime =
            socket.data.identity.expiresAt -
            Date.now();

        const expiryTimer = setTimeout(
            () => {
                socket.disconnect(true);
            },
            Math.max(0, remainingTime)
        );

        registerRideEvents(
            io,
            socket
        );

        socket.on(
            'connection:test',

            async (acknowledge) => {
                if (
                    typeof acknowledge !== 'function'
                ) {
                    return;
                }

                try {
                    const identity =
                        await verifySocketToken(
                            socket.handshake.auth.token
                        );

                    acknowledge({
                        success: true,

                        message: 'Socket.IO is working',

                        userId: identity.userId,

                        name: identity.name,

                        timestamp:
                            new Date().toISOString()
                    });

                } catch {
                    acknowledge({
                        success: false,
                        message: 'Session expired'
                    });

                    socket.disconnect(true);
                }
            }
        );

        socket.on('disconnect', (reason) => {
            clearTimeout(expiryTimer);

            console.log(
                'Rider socket disconnected:',
                socket.id,
                reason
            );
        });
    });

    console.log(
        'Socket.IO server initialized successfully'
    );

    return io;
};

module.exports = initializeSocket;