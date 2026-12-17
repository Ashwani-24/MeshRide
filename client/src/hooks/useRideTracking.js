import { useEffect, useRef, useState } from 'react';

import {
    queueLocation,
    getPendingLocation,
    confirmLocation,
    discardPendingLocation
} from '../db/locationQueue';

function mergeLocation(previous, incoming) {
    const user = incoming?.userId;
    const userId = typeof user === 'object' ? user?._id : user;
    if (!userId) return previous;

    const location = {
        ...incoming,
        userId: String(userId),
        name: incoming.name || user?.name || 'Group rider'
    };

    const existing = previous.find(item => item.userId === location.userId);
    if (existing && Date.parse(existing.recordedAt) >= Date.parse(location.recordedAt)) {
        return previous;
    }
    return [...previous.filter(item => item.userId !== location.userId), location];
}

function useRideTracking({ socket, connected, rideId, userId, location, sharingEnabled, captureEnabled }) {
    const [room, setRoom] = useState(null);
    const [riders, setRiders] = useState([]);
    const [trackingError, setTrackingError] = useState('');
    const [uploadStatus, setUploadStatus] = useState('idle');
    const [lastSyncedAt, setLastSyncedAt] = useState(null);
    const [pendingCount, setPendingCount] = useState(0);
    const lastCaptured = useRef(null);
    const sharingScope = useRef(null);
    const busy = useRef(false);
    const storageChain = useRef(Promise.resolve());
    const scope = userId && rideId ? `${userId}:${rideId}` : null;
    const roomJoined = Boolean(connected && socket?.connected && room?.socket === socket && room?.scope === scope);

    useEffect(() => {
        setRiders([]);
        setLastSyncedAt(null);
        setPendingCount(0);
        lastCaptured.current = null;
    }, [scope]);

    useEffect(() => {
        setRoom(null);
        if (!socket || !connected || !scope) return;
        let disposed = false;
        const receive = incoming => {
            if (!disposed && String(incoming?.rideId) === rideId) {
                setRiders(previous => mergeLocation(previous, incoming));
            }
        };
        const removed = payload => {
            if (!disposed && String(payload?.rideId) === rideId) {
                joined = false;
                setRoom(null);
                setRiders([]);
                setTrackingError('Ride room access unavailable. Rechecking authorization.');
            }
        };
        socket.on('ride:removed', removed);
        socket.on('location:updated', receive);
        let joining = false;
        let joined = false;
        const join = () => {
            if (disposed || joining || joined || !socket.connected) return;
            joining = true;
            socket.timeout(10000).emit('ride:join', { rideId }, (error, response) => {
            joining = false;
            if (disposed) return;
            if (error || !response?.success) {
                setTrackingError(response?.message || 'Ride room connection failed');
                return;
            }
            setRiders(previous => (response.locations || []).reduce(mergeLocation, previous));
            joined = true;
            setRoom({ socket, scope });
            setTrackingError('');
            });
        };
        join();
        const retry = setInterval(join, 15000);
        return () => {
            disposed = true;
            clearInterval(retry);
            socket.off('ride:removed', removed);
            socket.off('location:updated', receive);
            if (socket.connected) socket.volatile.emit('ride:leave', { rideId }, () => {});
        };
    }, [socket, connected, rideId, scope]);

    // Capture only new GPS measurements while the rider has opted in.
    useEffect(() => {
        if (!scope || !captureEnabled || !location) return;
        const stamp = Date.parse(location.timestamp);
        if (!Number.isFinite(stamp) || Date.now() - stamp > 30000) return;
        if (lastCaptured.current === `${scope}:${stamp}`) return;
        const captureKey = `${scope}:${stamp}`;
        lastCaptured.current = captureKey;
        let disposed = false;
        const task = storageChain.current.catch(() => {}).then(() => queueLocation(userId, rideId, location));
        storageChain.current = task;
        task.then(() => {
            if (!disposed) {
                setPendingCount(1);
                setUploadStatus('queued');
            }
        }).catch(() => {
            if (lastCaptured.current === captureKey) lastCaptured.current = null;
            if (!disposed) {
                setUploadStatus('failed');
                setTrackingError('Local location storage failed');
            }
        });
        return () => { disposed = true; };
    }, [scope, userId, rideId, location, captureEnabled]);

    // Explicit stop discards unsent positions for this account and ride.
    useEffect(() => {
        if (!scope) return;
        if (sharingEnabled) {
            sharingScope.current = scope;
            return;
        }
        // A reload does not discard pending data. A new opt-in is required to send it.
        if (sharingScope.current !== scope) {
            let disposed = false;
            getPendingLocation(userId, rideId).then(entry => {
                if (!disposed) setPendingCount(entry ? 1 : 0);
            }).catch(() => {
                if (!disposed) setTrackingError('Local storage unavailable');
            });
            return () => { disposed = true; };
        }
        sharingScope.current = null;
        lastCaptured.current = null;
        let disposed = false;
        const task = storageChain.current.catch(() => {}).then(() => discardPendingLocation(userId, rideId));
        storageChain.current = task;
        task.then(() => {
            if (!disposed) {
                setPendingCount(0);
                setUploadStatus('idle');
            }
        }).catch(() => {
            if (!disposed) setTrackingError('Unable to clear pending location');
        });
        return () => { disposed = true; };
    }, [scope, userId, rideId, sharingEnabled]);

    useEffect(() => {
        if (!scope || !sharingEnabled) return;
        let disposed = false;
        const sync = async () => {
            if (disposed || busy.current) return;
            busy.current = true;
            try {
                await storageChain.current.catch(() => {});
                const entry = await getPendingLocation(userId, rideId);
                if (disposed) return;
                setPendingCount(entry ? 1 : 0);
                if (!entry) return;
                if (!roomJoined || !socket?.connected) {
                    setUploadStatus('queued');
                    return;
                }
                setUploadStatus('sending');
                const response = await new Promise((resolve, reject) => {
                    socket.volatile.timeout(10000).emit('location:update', entry.payload, (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    });
                });
                if (!response?.success) throw new Error(response?.message || 'Location rejected');
                await confirmLocation(entry);
                const remaining = await getPendingLocation(userId, rideId);
                if (!disposed) {
                    setPendingCount(remaining ? 1 : 0);
                    setUploadStatus(remaining ? 'queued' : response.accepted ? 'synced' : 'ignored');
                    if (response.accepted) setLastSyncedAt(new Date().toISOString());
                    setTrackingError('');
                }
            } catch (error) {
                if (!disposed) {
                    setUploadStatus('failed');
                    setTrackingError(error.message || 'Synchronization failed');
                }
            } finally {
                busy.current = false;
            }
        };
        const timer = setInterval(sync, 5000);
        return () => {
            disposed = true;
            clearInterval(timer);
        };
    }, [scope, userId, rideId, sharingEnabled, roomJoined, socket]);

    return {
        roomJoined,
        riderLocations: riders.filter(item => String(item.rideId) === rideId),
        trackingError,
        uploadStatus,
        lastSyncedAt,
        pendingCount
    };
}

export default useRideTracking;
