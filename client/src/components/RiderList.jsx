import {
    Users,
    MapPin,
    LocateFixed
} from 'lucide-react';

import {
    getLocationColor,
    formatLocationAge,
    isLocationStale,
    POOR_ACCURACY_METRES
} from '../utils/locationUtils';

function RiderList({
    riderLocations = [],
    currentUserId,
    connected,
    now
}) {
    return (
        <section className="rider-list">

            <div className="rider-list-header">

                <Users size={24} />

                <h2>Group rider locations</h2>

                <span>
                    {riderLocations.length}
                </span>

            </div>

            {!connected && (
                <p className="tracking-notice">
                    Connection unavailable.
                    Displaying previously received
                    locations only.
                </p>
            )}

            {riderLocations.length === 0 && (
                <div className="empty-rider-list">

                    <MapPin size={35} />

                    <p>
                        No shared locations received yet.
                    </p>

                </div>
            )}

            {riderLocations.map((rider) => {
                const isCurrentUser =
                    String(rider.userId) ===
                    String(currentUserId);

                const stale =
                    isLocationStale(rider, now);

                const color =
                    getLocationColor(
                        rider,
                        now,
                        connected
                    );

                let status = 'Recent measurement';

                if (!connected || stale) {
                    status = 'Last-known location';

                } else if (
                    rider.accuracy >
                    POOR_ACCURACY_METRES
                ) {
                    status = 'Low accuracy';
                }

                return (
                    <article
                        key={rider.userId}
                        className="tracking-rider-row"
                    >

                        <div
                            className="tracking-rider-avatar"
                            style={{
                                color,
                                borderColor: color
                            }}
                        >
                            {rider.name
                                ?.charAt(0)
                                .toUpperCase() || 'R'
                            }
                        </div>

                        <div className="rider-information">

                            <h3>
                                {rider.name}

                                {isCurrentUser &&
                                    ' (You)'
                                }
                            </h3>

                            <p>{status}</p>

                            <small>
                                {formatLocationAge(
                                    rider.recordedAt,
                                    now
                                )}
                            </small>

                        </div>

                        <div className="rider-accuracy">

                            <LocateFixed size={18} />

                            <span>
                                {Math.round(
                                    rider.accuracy
                                )} m
                            </span>

                        </div>

                    </article>
                );
            })}

        </section>
    );
}

export default RiderList;