const Ride = require('../models/ride');
const RideMember = require('../models/rideMember');
const RiderLocation = require('../models/riderLocation');
const { Separation } = require('../models/rideSafety');
const { evaluate } = require('../utils/separation');

// Single server MVP: never infer separation from missing/stale positions.
async function evaluateRide(ride, now = Date.now()) {
    const [members, locations, previous] = await Promise.all([
        RideMember.find({ rideId: ride._id }).select('userId').lean(),
        RiderLocation.find({ rideId: ride._id }).lean(),
        Separation.find({ rideId: ride._id }).lean()
    ]);
    const byUser = new Map(locations.map(item => [String(item.userId), item]));
    const states = new Map(previous.map(item => [String(item.userId), item]));
    const leader = byUser.get(String(ride.leaderId));
    const operations = members.filter(item => String(item.userId) !== String(ride.leaderId)).map(item => {
        const userId = String(item.userId);
        const result = evaluate(states.get(userId), leader, byUser.get(userId), now);
        return { updateOne: { filter: { rideId: ride._id, userId }, update: { $set: result }, upsert: true } };
    });
    if (operations.length && await Ride.exists({ _id: ride._id, status: 'active' })) await Separation.bulkWrite(operations);
}

function startSafetyMonitor() {
    let running = false;
    const run = async () => {
        if (running) return;
        running = true;
        try {
            for await (const ride of Ride.find({ status: 'active' }).select('_id leaderId').lean().cursor()) {
                try { await evaluateRide(ride); }
                catch (error) { console.error('Safety evaluation failed:', error.message); }
            }
        } catch (error) { console.error('Safety monitor unavailable:', error.message); }
        finally { running = false; }
    };
    const timer = setInterval(run, 5000);
    timer.unref();
    run();
    return () => clearInterval(timer);
}
module.exports = { evaluateRide, startSafetyMonitor };
