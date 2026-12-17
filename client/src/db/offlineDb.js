import Dexie from 'dexie';

const offlineDb = new Dexie('MeshRideOffline');

offlineDb.version(1).stores({
    pendingLocations:
        '&key, userId, rideId, recordedAt, updatedAt'
});

offlineDb.version(2).stores({
    pendingLocations: '&key, userId, rideId, recordedAt, updatedAt',
    pendingSos: '&key, [userId+rideId], userId, rideId, requestedAt'
});

export default offlineDb;
