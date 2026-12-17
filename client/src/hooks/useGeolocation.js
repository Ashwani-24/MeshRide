import {
    useEffect,
    useState
} from 'react';

function useGeolocation(enabled = false) {
    const [location, setLocation] =
        useState(null);

    const [error, setError] =
        useState('');

    const [status, setStatus] =
        useState('idle');

    useEffect(() => {
        if (!enabled) {
            setStatus('idle');
            setLocation(null);
            setError('');

            return;
        }

        if (!navigator.geolocation) {
            setError(
                'Geolocation is not supported.'
            );

            setStatus('error');

            return;
        }

        if (!window.isSecureContext) {
            setError(
                'Location requires HTTPS or localhost.'
            );

            setStatus('error');

            return;
        }

        setStatus('locating');
        setError('');

        let disposed = false;

        const watchId =
            navigator.geolocation.watchPosition(
                (position) => {
                    if (disposed) {
                        return;
                    }

                    const { coords } = position;

                    setLocation({
                        latitude: coords.latitude,

                        longitude: coords.longitude,

                        accuracy: coords.accuracy,

                        altitude: coords.altitude,

                        speed: coords.speed,

                        heading: coords.heading,

                        timestamp: new Date(
                            position.timestamp
                        ).toISOString()
                    });

                    setError('');
                    setStatus('tracking');
                },

                (locationError) => {
                    if (disposed) {
                        return;
                    }

                    let message =
                        'Unable to retrieve location.';

                    switch (locationError.code) {
                        case 1:
                            message =
                                'Location permission denied.';
                            break;

                        case 2:
                            message =
                                'Device location is unavailable.';
                            break;

                        case 3:
                            message =
                                'Location request timed out.';
                            break;

                        default:
                            break;
                    }

                    setError(message);
                    setStatus('error');
                },

                {
                    enableHighAccuracy: true,

                    timeout: 15000,

                    maximumAge: 5000
                }
            );

        return () => {
            disposed = true;

            navigator.geolocation.clearWatch(
                watchId
            );
        };

    }, [enabled]);

    return {
        location,
        error,
        status,
        isTracking: status === 'tracking'
    };
}

export default useGeolocation;