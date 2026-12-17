import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import offlineDb from '../db/offlineDb';

const EMPTY = { separations: [], alerts: [], waypoints: [] };
const base = rideId => `/rides/${rideId}/safety`;
const request = (token, method, url, data) => api({ method, url, data, headers: { Authorization: `Bearer ${token}` } }).then(response => response.data);

export default function useRideSafety({ rideId, userId, accessToken, enabled }) {
    const scope = enabled && rideId && userId ? `${userId}:${rideId}` : null;
    const [snapshot, setSnapshot] = useState(null);
    const [pending, setPending] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [busy, setBusy] = useState(false);
    const syncRunning = useRef(false);
    const actionRunning = useRef(false);
    const identity = useRef(scope);
    useEffect(() => { identity.current = scope; }, [scope]);
    const report = useCallback((message, error = false) => {
        if (identity.current === scope) setFeedback({ scope, message, error });
    }, [scope]);
    const load = useCallback(async () => {
        if (!scope || !accessToken) return;
        const data = await request(accessToken, 'get', base(rideId));
        if (identity.current === scope) setSnapshot({ scope, data, at: Date.now() });
    }, [scope, accessToken, rideId]);
    const readPending = useCallback(async () => {
        if (!scope) return [];
        const items = await offlineDb.pendingSos.where('[userId+rideId]').equals([String(userId), rideId]).toArray();
        if (identity.current === scope) setPending({ scope, items });
        return items;
    }, [scope, userId, rideId]);
    const sync = useCallback(async () => {
        if (!scope || syncRunning.current) return;
        syncRunning.current = true;
        try {
            const items = await readPending();
            if (!navigator.onLine || !accessToken) return;
            for (const item of items) {
                if (identity.current !== scope) break;
                await request(accessToken, 'post', `${base(rideId)}/sos`, item.payload);
                await offlineDb.pendingSos.delete(item.key);
                report('SOS saved on server. Group acknowledgement is still required.');
            }
            await readPending();
        } catch (error) {
            report(error.response?.data?.message || 'SOS delivery not confirmed; retained locally for retry.', true);
        } finally { syncRunning.current = false; }
    }, [scope, readPending, accessToken, rideId, report]);
    useEffect(() => {
        if (!scope) return;
        let disposed = false;
        let running = false;
        const tick = async () => {
            if (disposed || running) return;
            running = true;
            try {
                await sync();
                if (!disposed && navigator.onLine) await load();
            } catch (error) {
                if (!disposed) report(error.response?.data?.message || 'Safety updates unavailable. Showing last received information.', true);
            } finally { running = false; }
        };
        tick();
        const timer = setInterval(tick, 5000);
        window.addEventListener('online', tick);
        return () => { disposed = true; clearInterval(timer); window.removeEventListener('online', tick); };
    }, [scope, sync, load, report]);
    const act = async (operation) => {
        if (!scope || actionRunning.current) return;
        actionRunning.current = true;
        setBusy(true);
        try { await operation(); }
        catch (error) { report(error.response?.data?.message || error.message || 'Operation failed', true); }
        finally { actionRunning.current = false; setBusy(false); }
    };
    const sendSos = (message, location) => act(async () => {
        const eventId = crypto.randomUUID();
        const payload = { eventId, message: message.trim(), requestedAt: new Date().toISOString(), location: null };
        if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude) && Number.isFinite(location.accuracy) && Number.isFinite(Date.parse(location.timestamp))) {
            payload.location = { latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy, recordedAt: location.timestamp };
        }
        await offlineDb.pendingSos.add({ key: `${scope}:${eventId}`, userId: String(userId), rideId, requestedAt: payload.requestedAt, payload });
        await readPending();
        report('SOS saved on this device. Not delivered until server confirmation.');
        await sync();
        if (navigator.onLine) await load();
    });
    const mutate = (method, path, data) => act(async () => {
        await request(accessToken, method, `${base(rideId)}${path}`, data);
        report('Saved on server.');
        await load();
    });
    return {
        ...(snapshot?.scope === scope ? snapshot.data : EMPTY),
        observedAt: snapshot?.scope === scope ? snapshot.at : null,
        pendingSos: pending?.scope === scope ? pending.items : [],
        feedback: feedback?.scope === scope ? feedback : null,
        busy,
        sendSos,
        acknowledge: id => mutate('patch', `/sos/${id}/ack`),
        resolve: id => mutate('patch', `/sos/${id}/resolve`),
        addWaypoint: data => mutate('post', '/waypoints', data),
        markReached: id => mutate('patch', `/waypoints/${id}/reached`)
    };
}
