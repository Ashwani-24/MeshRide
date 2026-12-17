import offlineDb from './offlineDb';

const MAX_AGE = 24 * 60 * 60 * 1000;
const makeKey = (userId, rideId) => `${userId}:${rideId}`;

export async function queueLocation(userId, rideId, location) {
    const recordedAt = Date.parse(location.timestamp);
    if (!Number.isFinite(recordedAt) || recordedAt > Date.now() + 30000 ||
        !Number.isFinite(location.latitude) || Math.abs(location.latitude) > 90 ||
        !Number.isFinite(location.longitude) || Math.abs(location.longitude) > 180 ||
        !Number.isFinite(location.accuracy) || location.accuracy < 0) {
        throw new Error('Invalid GPS measurement');
    }

    const key = makeKey(userId, rideId);

    return offlineDb.transaction('rw', offlineDb.pendingLocations, async () => {
        const previous = await offlineDb.pendingLocations.get(key);
        if (previous && previous.recordedAt >= recordedAt) {
            return;
        }

        await offlineDb.pendingLocations.put({
            key,
            userId,
            rideId,
            recordedAt,
            updatedAt: Date.now(),
            eventId: crypto.randomUUID(),
            payload: {
                rideId,
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
                speed: Number.isFinite(location.speed) && location.speed >= 0 ? location.speed : null,
                heading: Number.isFinite(location.heading) && location.heading >= 0 && location.heading <= 360 ? location.heading : null,
                timestamp: location.timestamp
            }
        });
    });
}

export async function getPendingLocation(userId, rideId) {
    const key = makeKey(userId, rideId);
    return offlineDb.transaction('rw', offlineDb.pendingLocations, async () => {
        const entry = await offlineDb.pendingLocations.get(key);
        if (entry && Date.now() - entry.recordedAt > MAX_AGE) {
            await offlineDb.pendingLocations.delete(key);
            return undefined;
        }
        return entry;
    });
}

export async function confirmLocation(entry) {
    return offlineDb.transaction('rw', offlineDb.pendingLocations, async () => {
        const current = await offlineDb.pendingLocations.get(entry.key);
        if (current?.eventId === entry.eventId) {
            await offlineDb.pendingLocations.delete(entry.key);
        }
    });
}

export async function discardPendingLocation(userId, rideId) {
    await offlineDb.pendingLocations.delete(makeKey(userId, rideId));
}
