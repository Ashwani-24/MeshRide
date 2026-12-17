import {
    useEffect,
    useState
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
    Bike,
    Plus,
    Users,
    Route,
    LogOut,
    RefreshCw
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { rideApi } from '../services/rideApi';

import CreateRideForm from '../components/CreateRideForm';
import JoinRideForm from '../components/JoinRideForm';
import RideCard from '../components/RideCard';

import '../styles/rides.css';

function Dashboard() {
    const navigate = useNavigate();

    const {
        user,
        accessToken,
        refreshAccessToken,
        logout
    } = useAuth();

    const [rides, setRides] =
        useState([]);

    const [members, setMembers] =
        useState(null);

    const [formType, setFormType] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [busy, setBusy] =
        useState(false);

    const [error, setError] =
        useState('');

    const [message, setMessage] =
        useState('');

    const [reloadKey, setReloadKey] =
        useState(0);

    useEffect(() => {
        let ignore = false;

        const loadRides = async () => {
            setLoading(true);
            setError('');

            try {
                const response =
                    await rideApi.getMyRides(
                        accessToken
                    );

                if (!ignore) {
                    setRides(response.rides);
                }

            } catch (error) {
                if (!ignore) {
                    setError(
                        error.response?.status === 401
                            ? 'Session expired. Refresh your session.'
                            : error.response?.data?.message ||
                                'Unable to retrieve rides'
                    );
                }

            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        if (accessToken) {
            loadRides();
        }

        return () => {
            ignore = true;
        };

    }, [accessToken, reloadKey]);

    const executeAuthenticated = async (
        operation
    ) => {
        try {
            return await operation(
                accessToken
            );

        } catch (error) {
            if (error.response?.status !== 401) {
                throw error;
            }

            const newToken =
                await refreshAccessToken();

            return operation(newToken);
        }
    };

    const runAction = async (
        operation,
        onSuccess
    ) => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError('');
        setMessage('');

        try {
            const response =
                await executeAuthenticated(
                    operation
                );

            if (onSuccess) {
                onSuccess(response);
            }

        } catch (error) {
            setError(
                error.response?.data?.errors?.[0]?.message ||
                error.response?.data?.message ||
                'Operation failed. Please try again.'
            );

        } finally {
            setBusy(false);
        }
    };

    const reloadRides = () => {
        setReloadKey(
            (previous) => previous + 1
        );
    };

    const handleRideSuccess = (response) => {
        setMessage(response.message);
        setFormType(null);
        setMembers(null);

        reloadRides();
    };

    const handleCreateRide = (data) => {
        runAction(
            (token) =>
                rideApi.createRide(token, data),

            handleRideSuccess
        );
    };

    const handleJoinRide = (joinCode) => {
        runAction(
            (token) =>
                rideApi.joinRide(token, joinCode),

            handleRideSuccess
        );
    };

    const handleStartRide = (rideId) => {
        runAction(
            (token) =>
                rideApi.startRide(token, rideId),

            handleRideSuccess
        );
    };

    const handleCompleteRide = (rideId) => {
        const confirmed = window.confirm(
            'Are you sure you want to complete this ride?'
        );

        if (!confirmed) {
            return;
        }

        runAction(
            (token) =>
                rideApi.completeRide(token, rideId),

            handleRideSuccess
        );
    };

    const handleCancelRide = (rideId) => {
        const confirmed = window.confirm(
            'Are you sure you want to cancel this ride?'
        );

        if (!confirmed) {
            return;
        }

        runAction(
            (token) =>
                rideApi.cancelRide(token, rideId),

            handleRideSuccess
        );
    };

    const handleViewMembers = (rideId) => {
        runAction(
            (token) =>
                rideApi.getRideMembers(
                    token,
                    rideId
                ),

            (response) => {
                setMembers(response.members);
            }
        );
    };

    const handleRefreshSession = async () => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError('');

        try {
            await refreshAccessToken();
            reloadRides();

        } catch {
            setError(
                'Unable to refresh session. Login again.'
            );

        } finally {
            setBusy(false);
        }
    };

    const handleLogout = async () => {
        setBusy(true);
        setError('');

        try {
            await logout();

            navigate('/login', {
                replace: true
            });

        } catch {
            setError(
                'Logout failed. Check your connection.'
            );

        } finally {
            setBusy(false);
        }
    };

    const activeRides = rides.filter(
        (ride) => ride.status === 'active'
    );

    const plannedRides = rides.filter(
        (ride) => ride.status === 'planned'
    );

    const activeMemberships = activeRides.reduce(
        (total, ride) =>
            total + ride.memberCount,
        0
    );

    return (
        <main className="dashboard">

            <header className="dashboard-header">

                <div className="brand-logo">
                    <Bike size={36} />
                    <span>MeshRide.</span>
                </div>

                <button
                    className="logout-button"
                    disabled={busy}
                    onClick={handleLogout}
                >
                    <LogOut size={18} />
                    Logout
                </button>

            </header>

            <section className="dashboard-content">

                <span className="form-eyebrow">
                    RIDER COMMAND CENTER
                </span>

                <h1>
                    Welcome, {user?.name}
                </h1>

                <p>
                    Manage your rides and
                    stay connected with your group.
                </p>

                {error && (
                    <div
                        className="error-message ride-notice"
                        role="alert"
                    >
                        {error}

                        <button
                            className="secondary-button"
                            disabled={busy}
                            onClick={handleRefreshSession}
                        >
                            Refresh session
                        </button>

                    </div>
                )}

                {message && (
                    <div
                        className="success-message ride-notice"
                        role="status"
                    >
                        {message}
                    </div>
                )}

                <div className="dashboard-grid">

                    <article className="dashboard-card">

                        <Route size={28} />

                        <h3>Active rides</h3>

                        <strong>
                            {loading
                                ? '—'
                                : activeRides.length
                            }
                        </strong>

                    </article>

                    <article className="dashboard-card">

                        <Users size={28} />

                        <h3>Active ride memberships</h3>

                        <strong>
                            {loading
                                ? '—'
                                : activeMemberships
                            }
                        </strong>

                    </article>

                    <article className="dashboard-card">

                        <Route size={28} />

                        <h3>Planned rides</h3>

                        <strong>
                            {loading
                                ? '—'
                                : plannedRides.length
                            }
                        </strong>

                    </article>

                    <article className="dashboard-card">

                        <Route size={28} />

                        <h3>Total rides</h3>

                        <strong>
                            {loading
                                ? '—'
                                : rides.length
                            }
                        </strong>

                    </article>

                </div>

                <div className="ride-toolbar">

                    <button
                        className="primary-button"
                        disabled={busy}
                        onClick={() =>
                            setFormType('create')
                        }
                    >
                        <Plus size={20} />
                        Create ride
                    </button>

                    <button
                        className="secondary-button"
                        disabled={busy}
                        onClick={() =>
                            setFormType('join')
                        }
                    >
                        <Users size={20} />
                        Join ride
                    </button>

                    <button
                        className="secondary-button"
                        disabled={loading || busy}
                        onClick={reloadRides}
                    >
                        <RefreshCw size={18} />
                        Refresh
                    </button>

                </div>

                {formType === 'create' && (
                    <CreateRideForm
                        loading={busy}
                        onSubmit={handleCreateRide}
                        onClose={() =>
                            setFormType(null)
                        }
                    />
                )}

                {formType === 'join' && (
                    <JoinRideForm
                        loading={busy}
                        onSubmit={handleJoinRide}
                        onClose={() =>
                            setFormType(null)
                        }
                    />
                )}

                {members && (
                    <section className="members-panel">

                        <div className="ride-form-header">

                            <h2>Group members</h2>

                            <button
                                className="secondary-button"
                                onClick={() =>
                                    setMembers(null)
                                }
                            >
                                Close
                            </button>

                        </div>

                        {members.map((member) => (
                            <div
                                className="member-row"
                                key={member._id}
                            >

                                <div className="member-avatar">

                                    {(member.userId?.name ||
                                        'Rider')
                                        .charAt(0)
                                        .toUpperCase()
                                    }

                                </div>

                                <div>

                                    <strong>
                                        {member.userId?.name ||
                                            'Unknown rider'
                                        }
                                    </strong>

                                    <p>{member.role}</p>

                                </div>

                            </div>
                        ))}

                    </section>
                )}

                <section className="my-rides-section">

                    <h2>My rides</h2>

                    {loading && (
                        <p>Loading your rides...</p>
                    )}

                    {!loading &&
                        !error &&
                        rides.length === 0 && (
                        <div className="empty-rides">

                            <Route size={40} />

                            <h3>No rides yet</h3>

                            <p>
                                Create or join your
                                first group ride.
                            </p>

                        </div>
                    )}

                    <div className="rides-grid">

                        {rides.map((ride) => (
                            <RideCard
                                key={ride._id}
                                ride={ride}
                                loading={busy}
                                onStart={handleStartRide}
                                onComplete={handleCompleteRide}
                                onCancel={handleCancelRide}
                                onViewMembers={handleViewMembers}
                            />
                        ))}

                    </div>

                </section>

            </section>

        </main>
    );
}

export default Dashboard;