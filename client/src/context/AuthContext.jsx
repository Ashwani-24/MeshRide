import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
let refreshPromise = null;
const withSessionLock = task => navigator.locks
    ? navigator.locks.request('meshride-auth-session', task)
    : task();

function refreshSession() {
    if (!refreshPromise) {
        refreshPromise = withSessionLock(() => api.post('/auth/refresh')).finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [accessToken, setAccessToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionError, setSessionError] = useState('');
    const generation = useRef(0);
    const currentUser = useRef(null);
    const changing = useRef(false);

    const clearSession = useCallback(() => {
        currentUser.current = null;
        setUser(null);
        setAccessToken(null);
        setSessionError('');
    }, []);
    const applySession = useCallback(data => {
        if (!data?.user?.id || !data.accessToken) throw new Error('Incomplete authentication response');
        currentUser.current = String(data.user.id);
        setUser(data.user);
        setAccessToken(data.accessToken);
        setSessionError('');
    }, []);
    const restoreSession = useCallback(async () => {
        if (changing.current) return;
        const epoch = generation.current;
        setLoading(true);
        try {
            const response = await refreshSession();
            if (epoch === generation.current) applySession(response.data);
        } catch (error) {
            if (epoch === generation.current) {
                if (error.response?.status === 401) clearSession();
                else setSessionError('Unable to connect to MeshRide.');
            }
        } finally {
            if (epoch === generation.current) setLoading(false);
        }
    }, [applySession, clearSession]);
    useEffect(() => { restoreSession(); }, [restoreSession]);

    const login = useCallback(async credentials => {
        if (changing.current) throw new Error('Authentication operation already running');
        changing.current = true;
        generation.current++;
        try {
            // Wait for an already-running rotation before replacing the cookie.
            if (refreshPromise) await refreshPromise.catch(() => {});
            const response = await withSessionLock(() => api.post('/auth/login', credentials));
            applySession(response.data);
            return response.data;
        } finally { changing.current = false; setLoading(false); }
    }, [applySession]);
    const register = useCallback(async userData => (await api.post('/auth/register', userData)).data, []);
    const logout = useCallback(async () => {
        if (changing.current) throw new Error('Authentication operation already running');
        changing.current = true;
        generation.current++;
        try {
            if (refreshPromise) await refreshPromise.catch(() => {});
            await withSessionLock(() => api.post('/auth/logout'));
            clearSession();
        } finally { changing.current = false; setLoading(false); }
    }, [clearSession]);
    const refreshAccessToken = useCallback(async () => {
        if (changing.current) throw new Error('Authentication is changing');
        const epoch = generation.current;
        const expected = currentUser.current;
        try {
            const response = await refreshSession();
            if (epoch !== generation.current) throw new Error('Session changed during renewal');
            if (expected && String(response.data.user?.id) !== expected) {
                generation.current++;
                clearSession();
                throw new Error('Account changed in another tab. Sign in again.');
            }
            applySession(response.data);
            return response.data.accessToken;
        } catch (error) {
            if (epoch === generation.current && error.response?.status === 401) clearSession();
            throw error;
        }
    }, [applySession, clearSession]);
    return (
        <AuthContext.Provider value={{ user, accessToken, loading, sessionError, login, register, logout, restoreSession, refreshAccessToken, isAuthenticated: Boolean(user) }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used inside AuthProvider');
    return context;
}
