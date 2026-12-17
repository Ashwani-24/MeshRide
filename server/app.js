const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');
const serveClient = process.env.SERVE_CLIENT === 'true';

const authRoutes = require('./routes/authRoutes');
const rideRoutes = require('./routes/rideRoutes');
const safetyRoutes = require('./routes/safetyRoutes');

const app = express();

app.use(helmet(serveClient ? {
    contentSecurityPolicy: { directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'", ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : [])],
        workerSrc: ["'self'"]
    } }
} : {}));

app.use(
    cors({
        origin: process.env.CLIENT_URL,
        credentials: true
    })
);

app.use(
    express.json({
        limit: '100kb'
    })
);

app.use(cookieParser());

app.get('/', (req, res, next) => {
    if (serveClient) return next();
    res.status(200).json({
        success: true,
        message: 'Welcome to MeshRide API'
    });
});

app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
        success: true,
        service: 'MeshRide API',
        status: 'running',
        timestamp: new Date().toISOString()
    });
});

// Authentication routes

app.use(
    '/api/v1/auth',
    authRoutes
);

app.use('/api/v1/rides/:rideId/safety', safetyRoutes);

// Ride management routes

app.use(
    '/api/v1/rides',
    rideRoutes
);

// Optional same-origin deployment of the Vite production build.
if (serveClient) {
    const dist = path.resolve(__dirname, '../client/dist');
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Build client before enabling SERVE_CLIENT');
    app.use(express.static(dist, { index: false, setHeaders: (res, filename) => {
        if (filename.endsWith('sw.js') || filename.endsWith('index.html')) res.set('Cache-Control', 'no-cache');
    } }));
    app.get(/^(?!\/api(?:\/|$)|\/socket\.io(?:\/|$)).*$/, (req, res, next) => {
        if (!req.accepts('html') || path.extname(req.path)) return next();
        res.set('Cache-Control', 'no-cache');
        res.sendFile(path.join(dist, 'index.html'));
    });
}

// Undefined routes

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
});

module.exports = app;