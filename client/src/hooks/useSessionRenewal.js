import { useEffect, useRef, useState } from 'react';

// Decode only for scheduling; the server verifies the signature.
export function expiryOf(token) {
    try {
        const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const { exp } = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
        return Number.isFinite(exp) ? exp * 1000 : 0;
    } catch {
        return 0;
    }
}

export default function useSessionRenewal({ accessToken, refreshAccessToken, enabled = true }) {
    const refresh = useRef(refreshAccessToken);
    const busy = useRef(false);
    const [renewing, setRenewing] = useState(false);
    const [renewalError, setRenewalError] = useState('');
    const [lastRenewedAt, setLastRenewedAt] = useState(null);
    useEffect(() => { refresh.current = refreshAccessToken; }, [refreshAccessToken]);
    useEffect(() => {
        if (!enabled || !accessToken) return;
        let disposed = false;
        let rejected = false;
        const check = async () => {
            if (disposed || rejected || busy.current || !navigator.onLine || expiryOf(accessToken) - Date.now() > 60000) return;
            busy.current = true;
            setRenewing(true);
            try {
                await refresh.current();
                if (!disposed) {
                    setLastRenewedAt(new Date().toISOString());
                    setRenewalError('');
                }
            } catch (error) {
                rejected = error.response?.status === 401;
                if (!disposed) setRenewalError(rejected ? 'Session expired. Sign in again.' : 'Session renewal unavailable; retrying.');
            } finally {
                busy.current = false;
                if (!disposed) setRenewing(false);
            }
        };
        setRenewing(false);
        setRenewalError('');
        const timer = setInterval(check, 15000);
        window.addEventListener('online', check);
        document.addEventListener('visibilitychange', check);
        check();
        return () => {
            disposed = true;
            clearInterval(timer);
            window.removeEventListener('online', check);
            document.removeEventListener('visibilitychange', check);
        };
    }, [accessToken, enabled]);
    return { renewing, renewalError, lastRenewedAt };
}
