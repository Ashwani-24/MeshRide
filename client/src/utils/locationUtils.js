export const STALE_LOCATION_MS = 30000;

export const POOR_ACCURACY_METRES = 100;

export const getLocationAge = (
    recordedAt,
    now = Date.now()
) => {
    const timestamp =
        new Date(recordedAt).getTime();

    if (!Number.isFinite(timestamp)) {
        return Infinity;
    }

    return Math.max(
        0,
        now - timestamp
    );
};

export const isLocationStale = (
    location,
    now = Date.now()
) => {
    return getLocationAge(
        location.recordedAt,
        now
    ) > STALE_LOCATION_MS;
};

export const formatLocationAge = (
    recordedAt,
    now = Date.now()
) => {
    const age = getLocationAge(
        recordedAt,
        now
    );

    if (!Number.isFinite(age)) {
        return 'Unknown';
    }

    const seconds = Math.floor(age / 1000);

    if (seconds < 5) {
        return 'Just now';
    }

    if (seconds < 60) {
        return `${seconds}s ago`;
    }

    const minutes =
        Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes}m ago`;
    }

    const hours =
        Math.floor(minutes / 60);

    return `${hours}h ago`;
};

export const getLocationColor = (
    location,
    now = Date.now(),
    connected = true
) => {
    if (
        !connected ||
        isLocationStale(location, now)
    ) {
        return '#d97706';
    }

    if (
        location.accuracy >
        POOR_ACCURACY_METRES
    ) {
        return '#a855f7';
    }

    return '#16a34a';
};