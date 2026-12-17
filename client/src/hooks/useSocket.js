import { useEffect, useState } from 'react';
import { createSocket } from '../services/socket';

export default function useSocket(accessToken, enabled = true) {
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!enabled || !accessToken) return;
        const socket = createSocket(accessToken);
        let disposed = false;
        const update = (connected, error = '') => {
            if (!disposed) setState({ socket, accessToken, connected, error });
        };
        socket.on('connect', () => update(true));
        socket.on('disconnect', () => update(false, 'Connection interrupted'));
        socket.on('connect_error', error => update(false, error.message));
        const connect = () => {
            if (!disposed && navigator.onLine && !socket.connected && !socket.active) socket.connect();
        };
        const offline = () => {
            socket.disconnect();
            update(false, 'Network unavailable');
        };
        window.addEventListener('online', connect);
        window.addEventListener('offline', offline);
        // Also recovers when the server restarts or automatic retries are exhausted.
        const timer = setInterval(connect, 15000);
        update(false);
        connect();
        return () => {
            disposed = true;
            clearInterval(timer);
            window.removeEventListener('online', connect);
            window.removeEventListener('offline', offline);
            socket.removeAllListeners();
            socket.disconnect();
        };
    }, [accessToken, enabled]);
    const current = enabled && state?.accessToken === accessToken ? state : null;
    return { socket: current?.socket ?? null, connected: Boolean(current?.connected), connectionError: current?.error ?? '' };
}
