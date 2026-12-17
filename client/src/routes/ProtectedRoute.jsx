import { Navigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children }) {
    const {
        isAuthenticated,
        loading,
        sessionError,
        restoreSession
    } = useAuth();

    if (loading) {
        return (
            <div className="loading-screen">

                <div className="spinner"></div>

                <p>
                    Connecting to MeshRide...
                </p>

            </div>
        );
    }

    if (sessionError) {
        return (
            <div className="loading-screen">

                <h2>Connection unavailable</h2>

                <p>{sessionError}</p>

                <button
                    className="primary-button"
                    onClick={restoreSession}
                >
                    Retry connection
                </button>

            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }

    return children;
}

export default ProtectedRoute;