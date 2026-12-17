
import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    useNavigate,
    useParams
} from 'react-router-dom';

import {
    ArrowLeft,
    Navigation,
    LocateFixed,
    MapPin,
    Users,
    Radio,
    Square,
    Wifi,
    WifiOff
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { rideApi } from '../services/rideApi';

import useGeolocation from '../hooks/useGeolocation';
import useSocket from '../hooks/useSocket';
import useRideTracking from '../hooks/useRideTracking';
import useSessionRenewal from '../hooks/useSessionRenewal';
import useRideSafety from '../hooks/useRideSafety';
import RideSafetyPanel from '../components/RideSafetyPanel';
import LiveMap from '../components/LiveMap';
import RiderList from '../components/RiderList';

import '../styles/map.css';

const uploadLabels = {
    idle: 'Waiting for location',
    queued: 'Saved locally — pending sync',
    sending: 'Sending location',
    synced: 'Server confirmed',
    failed: 'Upload failed',
    ignored: 'Older measurement ignored',
    disconnected: 'Not connected'
};

function RideMap() {
    const navigate = useNavigate();

    const { rideId } = useParams();

    const {
        user,
        accessToken,
        refreshAccessToken
    } = useAuth();

    const [ride, setRide] = useState(null);
    const verifiedRide = useRef(null);
    const [rideWarning, setRideWarning] = useState('');

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [gpsEnabled, setGpsEnabled] =
        useState(false);

    const [followLocation, setFollowLocation] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [refreshError, setRefreshError] =
        useState('');

    const [now, setNow] =
        useState(Date.now());

    const isActive =
        String(ride?._id) === rideId &&
        ride?.status === 'active';

    const currentUserId =
        user?._id || user?.id;

    const { renewing, renewalError, lastRenewedAt } = useSessionRenewal({
        accessToken, refreshAccessToken
    });

    // Individual device GPS

    const {
        location,
        status,
        error: locationError
    } = useGeolocation(
        gpsEnabled && isActive
    );

    // Authenticated Socket.IO connection

    const {
        socket,
        connected,
        connectionError
    } = useSocket(
        accessToken,
        isActive
    );

    // Private ride room and group tracking

    const {
        roomJoined,
        riderLocations,
        trackingError,
        uploadStatus,
        lastSyncedAt,
        pendingCount
    } = useRideTracking({
        socket,

        connected,

        rideId: isActive
            ? rideId
            : null,

        location,

        userId: currentUserId ? String(currentUserId) : null,

        sharingEnabled: gpsEnabled && isActive,

        captureEnabled:
            gpsEnabled &&
            isActive &&
            status === 'tracking'
    });

    const safety = useRideSafety({ rideId, userId: currentUserId ? String(currentUserId) : null, accessToken, enabled: isActive });

    const groupConnected =
        connected && roomJoined;

    // Update location freshness every second

    useEffect(() => {
        const intervalId = setInterval(
            () => {
                setNow(Date.now());
            },

            1000
        );

        return () => {
            clearInterval(intervalId);
        };

    }, []);

    // Disable sharing when changing rides

    useEffect(() => {
        setGpsEnabled(false);
        verifiedRide.current = null;
        setRide(null);

    }, [rideId]);

    // Retrieve authorized ride information

    useEffect(() => {
        let disposed = false;
        let checking = false;

        const loadRide = async () => {
            if (checking || disposed) return;
            checking = true;
            if (verifiedRide.current?._id !== rideId) setLoading(true);
            setError('');

            try {
                let response;

                try {
                    response =
                        await rideApi.getRideDetails(
                            accessToken,
                            rideId
                        );

                } catch (requestError) {
                    if (
                        requestError.response?.status !== 401
                    ) {
                        throw requestError;
                    }

                    const newToken =
                        await refreshAccessToken();

                    response =
                        await rideApi.getRideDetails(
                            newToken,
                            rideId
                        );
                }

                if (!disposed) {
                    verifiedRide.current = response.ride;
                    setRide(response.ride);
                    setRideWarning('');

                    if (
                        response.ride.status !== 'active'
                    ) {
                        setGpsEnabled(false);
                    }
                }

            } catch (requestError) {
                if (!disposed) {
                    const code = requestError.response?.status;
                    if (verifiedRide.current?._id === rideId && (!code || code >= 500 || code === 429)) {
                        setRideWarning('Ride status could not be refreshed. Displaying last verified ride; uploads require server authorization.');
                        return;
                    }
                    verifiedRide.current = null;
                    setRide(null);
                    setGpsEnabled(false);

                    setError(
                        requestError.response?.data?.message ||
                        'Unable to load ride information.'
                    );
                }

            } finally {
                checking = false;
                if (!disposed) {
                    setLoading(false);
                }
            }
        };

        if (accessToken) loadRide();
        const timer = setInterval(() => { if (accessToken && navigator.onLine) loadRide(); }, 20000);
        const online = () => { if (accessToken) loadRide(); };
        window.addEventListener('online', online);
        return () => {
            disposed = true;
            clearInterval(timer);
            window.removeEventListener('online', online);
        };

    }, [rideId, accessToken, refreshAccessToken]);

    // Manually refresh an expired connection

    const refreshConnection = async () => {
        setRefreshing(true);
        setRefreshError('');

        try {
            await refreshAccessToken();

        } catch {
            setRefreshError(
                'Unable to refresh your session.'
            );

        } finally {
            setRefreshing(false);
        }
    };

    const speed = location?.speed == null
        ? 'Unavailable'
        : `${(location.speed * 3.6).toFixed(1)} km/h`;

    const accuracy = location
        ? `${Math.round(location.accuracy)} m`
        : '—';

    const displayedUploadStatus = !gpsEnabled
        ? 'Not sharing'
        : pendingCount > 0 && !groupConnected
            ? 'Saved locally — pending sync'
        : status !== 'tracking' && pendingCount === 0
            ? 'Waiting for GPS'
            : uploadLabels[uploadStatus] ||
              'Waiting for location';

    // Loading screen

    if (loading) {
        return (
            <div className="loading-screen">

                Loading ride map...

            </div>
        );
    }

    // Error screen

    if (error || !ride) {
        return (
            <div className="loading-screen">

                <p>
                    {error || 'Ride not found.'}
                </p>

                <button
                    className="primary-button"
                    onClick={() =>
                        navigate('/dashboard')
                    }
                >
                    Return to dashboard
                </button>

            </div>
        );
    }

    return (
        <main className="map-page">

            {/* Ride header */}

            <header className="map-page-header">

                <button
                    className="secondary-button"
                    onClick={() =>
                        navigate('/dashboard')
                    }
                >
                    <ArrowLeft size={18} />

                    Dashboard
                </button>

                <div className="map-ride-title">

                    <h1>
                        {ride.title}
                    </h1>

                    <span>
                        {ride.startLocation?.name}
                        {' → '}
                        {ride.destination?.name}
                    </span>

                </div>

                <span
                    className={
                        `ride-status ${ride.status}`
                    }
                >
                    {ride.status}
                </span>

            </header>

            <section className="map-page-content">

                {isActive && (safety.alerts.length > 0 || safety.separations.some(item => item.active) || safety.pendingSos.length > 0) && (
                    <section className="safety-panel safety-alert" role="status" style={{ marginBottom: 16 }}>
                        <strong>Group safety requires attention</strong>
                        <p>{safety.alerts.length} open SOS alert(s) · {safety.separations.filter(item => item.active).length} open separation alert(s) · {safety.pendingSos.length} locally pending SOS</p>
                        <a href="#ride-safety">View safety details</a>
                    </section>
                )}
                {/* GPS controls */}

                <div className="map-toolbar">

                    <button
                        className="primary-button"
                        disabled={!isActive}
                        onClick={() =>
                            setGpsEnabled(
                                (previous) => !previous
                            )
                        }
                    >
                        {gpsEnabled
                            ? <Square size={18} />
                            : <Navigation size={18} />
                        }

                        {gpsEnabled
                            ? 'Stop sharing location'
                            : 'Enable GPS and share location'
                        }

                    </button>

                    <button
                        className="secondary-button"
                        aria-pressed={followLocation}
                        onClick={() =>
                            setFollowLocation(
                                (previous) => !previous
                            )
                        }
                    >
                        <LocateFixed size={18} />

                        Follow location:{' '}

                        {followLocation
                            ? 'On'
                            : 'Off'
                        }

                    </button>

                </div>

                {rideWarning && <p role="status" className="tracking-notice">{rideWarning}</p>}
                {/* Location sharing notice */}

                <p className="tracking-notice">

                    Sharing stores your latest pending GPS position
                    on this device and sends it to authorized ride
                    members when the connection is available.

                </p>

                {/* Real-time connection */}

                <section className="socket-status-panel">

                    <div className="socket-status-info">

                        <span
                            className={
                                groupConnected
                                    ? 'socket-dot connected'
                                    : 'socket-dot disconnected'
                            }
                        />

                        {connected
                            ? <Wifi size={20} />
                            : <WifiOff size={20} />
                        }

                        <strong>

                            {!isActive
                                ? 'Ride is not active'
                                : groupConnected
                                    ? 'Private ride room connected'
                                    : connected
                                        ? 'Connecting to ride room'
                                        : 'Real-time server disconnected'
                            }

                        </strong>

                    </div>

                    {isActive && !groupConnected && (
                        <button
                            className="secondary-button"
                            disabled={refreshing}
                            onClick={refreshConnection}
                        >
                            {refreshing
                                ? 'Refreshing...'
                                : 'Refresh connection'
                            }
                        </button>
                    )}

                    {connectionError && (
                        <p role="alert">
                            {connectionError}
                        </p>
                    )}

                    {trackingError && (
                        <p role="alert">
                            {trackingError}
                        </p>
                    )}

                    {renewing && <p role="status">Renewing secure session...</p>}
                    {renewalError && <p role="alert">{renewalError}</p>}
                    {refreshError && (
                        <p role="alert">
                            {refreshError}
                        </p>
                    )}

                </section>

                <section className="socket-status-panel">
                    <strong>Offline synchronization</strong>
                    <p role="status">
                        Pending locations: {pendingCount}
                        {!gpsEnabled && pendingCount > 0 && ' — enable sharing to resume synchronization'}
                    </p>
                    <p>
                        {groupConnected
                            ? 'Connected — synchronization available'
                            : 'Offline or room unavailable — uploads paused'}
                    </p>
                </section>

                {/* GPS error */}

                {locationError && (
                    <div
                        className="error-message"
                        role="alert"
                    >
                        {locationError}
                    </div>
                )}

                {/* Interactive group map */}

                <LiveMap
                    location={gpsEnabled && isActive ? location : null}
                    followLocation={followLocation}
                    riderLocations={
                        isActive ? riderLocations : []
                    }
                    currentUserId={currentUserId}
                    connected={groupConnected}
                    now={now}
                    waypoints={isActive ? safety.waypoints : []}
                />

                {/* Map legend */}

                <div className="map-legend">

                    <span>
                        <i
                            style={{
                                background: '#2563eb'
                            }}
                        />

                        You
                    </span>

                    <span>
                        <i
                            style={{
                                background: '#16a34a'
                            }}
                        />

                        Recent rider
                    </span>

                    <span>
                        <i
                            style={{
                                background: '#d97706'
                            }}
                        />

                        Last known
                    </span>

                    <span>
                        <i
                            style={{
                                background: '#a855f7'
                            }}
                        />

                        Low accuracy
                    </span>

                </div>

                {/* GPS statistics */}

                <div className="gps-stats-grid">

                    <article className="gps-stat-card">

                        <Radio size={24} />

                        <h3>
                            Location upload
                        </h3>

                        <strong>
                            {displayedUploadStatus}
                        </strong>

                    </article>

                    <article className="gps-stat-card">

                        <Navigation size={24} />

                        <h3>
                            Speed
                        </h3>

                        <strong>
                            {speed}
                        </strong>

                    </article>

                    <article className="gps-stat-card">

                        <LocateFixed size={24} />

                        <h3>
                            GPS accuracy
                        </h3>

                        <strong>
                            {accuracy}
                        </strong>

                    </article>

                    <article className="gps-stat-card">

                        <Users size={24} />

                        <h3>
                            Group members
                        </h3>

                        <strong>
                            {ride.memberCount}
                            {' / '}
                            {ride.maxMembers}
                        </strong>

                    </article>

                </div>

                {isActive && <RideSafetyPanel safety={safety} location={location} currentUserId={currentUserId} isLeader={ride.myRole === 'leader' || String(ride.leaderId) === String(currentUserId)} now={now} />}

                {/* Group rider locations */}

                <RiderList
                    riderLocations={
                        isActive ? riderLocations : []
                    }
                    currentUserId={currentUserId}
                    connected={groupConnected}
                    now={now}
                />

                {/* Device location details */}

                <section className="gps-details">

                    <h2>

                        <MapPin size={22} />

                        Device location information

                    </h2>

                    <p>
                        GPS status: {status}
                    </p>

                    <p>
                        Latitude:{' '}

                        {location
                            ? location.latitude.toFixed(6)
                            : '—'
                        }
                    </p>

                    <p>
                        Longitude:{' '}

                        {location
                            ? location.longitude.toFixed(6)
                            : '—'
                        }
                    </p>

                    <p>
                        Last GPS measurement:{' '}

                        {location
                            ? new Date(
                                location.timestamp
                            ).toLocaleString()
                            : 'Not available'
                        }
                    </p>

                    <p>
                        Last session renewal: {lastRenewedAt ? new Date(lastRenewedAt).toLocaleString() : 'Not yet renewed'}
                    </p>
                    <p>
                        Last confirmed upload:{' '}

                        {lastSyncedAt
                            ? new Date(
                                lastSyncedAt
                            ).toLocaleString()
                            : 'Not confirmed'
                        }
                    </p>

                    <p>
                        Real-time connection:{' '}

                        {groupConnected
                            ? 'Connected'
                            : 'Disconnected'
                        }
                    </p>

                    <p>
                        Stopping location sharing stops
                        new location submissions and clears unsent
                        positions for this ride. An upload already in
                        progress may still finish. Previously stored locations may
                        remain visible to your ride group.
                    </p>

                </section>

            </section>

        </main>
    );
}

export default RideMap;