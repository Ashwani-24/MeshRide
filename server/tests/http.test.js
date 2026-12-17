const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
const { locationUpdateSchema } = require('../validators/locationValidator');
const { Sos, Separation, Waypoint } = require('../models/rideSafety');

test('GPS schema rejects out-of-range coordinates', () => {
    const sample = { rideId: '123456789012345678901234', latitude: 28, longitude: 77, accuracy: 10, timestamp: new Date().toISOString() };
    assert.equal(locationUpdateSchema.safeParse(sample).success, true);
    assert.equal(locationUpdateSchema.safeParse({ ...sample, latitude: 91 }).success, false);
    assert.equal(locationUpdateSchema.safeParse({ ...sample, accuracy: -1 }).success, false);
});
test('SOS model has scoped event-id uniqueness', async () => {
    assert.ok(Sos.schema.indexes().some(([fields, options]) => fields.eventId === 1 && fields.rideId === 1 && fields.userId === 1 && options.unique));
    assert.ok(Separation.schema.indexes().some(([fields, options]) => fields.rideId === 1 && fields.userId === 1 && options.unique));
    await assert.rejects(new Waypoint({ kind: 'invalid' }).validate());
});
test('health endpoint and protected routes reject unauthenticated access', async () => {
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const root = `http://127.0.0.1:${server.address().port}`;
    try {
        const health = await fetch(`${root}/api/v1/health`);
        assert.equal(health.status, 200);
        assert.equal((await health.json()).success, true);
        const base = `${root}/api/v1/rides/123456789012345678901234/safety`;
        for (const [url, method] of [[base, 'GET'], [`${base}/sos`, 'POST'], [`${base}/waypoints`, 'POST'], [`${base}/sos/123456789012345678901234/ack`, 'PATCH']]) {
            assert.equal((await fetch(url, { method })).status, 401);
        }
        assert.equal((await fetch(`${root}/not-found`)).status, 404);
    } finally { await new Promise(resolve => server.close(resolve)); }
});

test('Socket.IO rejects a client without access token', async () => {
    const http = require('node:http');
    const initializeSocket = require('../sockets');
    const server = http.createServer(app);
    const io = initializeSocket(server);
    server.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/socket.io/?EIO=4&transport=polling`;
    try {
        const hello = await (await fetch(base)).text();
        const sid = JSON.parse(hello.slice(1)).sid;
        const url = `${base}&sid=${encodeURIComponent(sid)}`;
        const submitted = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '40' });
        assert.equal(submitted.status, 200);
        const denial = await (await fetch(url, { signal: AbortSignal.timeout(5000) })).text();
        assert.match(denial, /44.*Authentication failed/);
    } finally { await new Promise(resolve => io.close(resolve)); }
});
