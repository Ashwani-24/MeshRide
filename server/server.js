require('dotenv').config();

const http = require('http');

const app = require('./app');
const connectDB = require('./config/db');

const User = require('./models/user');
const Session = require('./models/session');
const Ride = require('./models/ride');
const RideMember = require('./models/rideMember');

const RiderLocation = require(
    './models/riderLocation'
);

const initializeSocket = require('./sockets');
const { Separation, Sos, Waypoint } = require('./models/rideSafety');
const { startSafetyMonitor } = require('./services/safetyService');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

server.on('error', (error) => {
    console.error(
        'HTTP server error:',
        error.message
    );

    process.exit(1);
});

const startServer = async () => {
    try {
        if (
            !process.env.JWT_ACCESS_SECRET ||
            process.env.JWT_ACCESS_SECRET.length < 32
        ) {
            throw new Error(
                'Configure a strong JWT_ACCESS_SECRET'
            );
        }

        await connectDB();

        await User.init();
        await Session.init();
        await Ride.init();
        await RideMember.init();
        await RiderLocation.init();
        await Promise.all([Separation.init(), Sos.init(), Waypoint.init()]);

        console.log(
            'User model initialized successfully'
        );

        console.log(
            'Session model initialized successfully'
        );

        console.log(
            'Ride model initialized successfully'
        );

        console.log(
            'RideMember model initialized successfully'
        );

        console.log(
            'RiderLocation model initialized successfully'
        );

        initializeSocket(server);
        startSafetyMonitor();

        server.listen(PORT, () => {
            console.log(
                `MeshRide API running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error(
            'Server startup failed:',
            error.message
        );

        process.exit(1);
    }
};

startServer();