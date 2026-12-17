import { Fragment, useEffect } from 'react';
import { MapContainer, TileLayer, Circle, CircleMarker, Popup, Tooltip, useMap } from 'react-leaflet';
import { formatLocationAge, getLocationColor, isLocationStale } from '../utils/locationUtils';
import 'leaflet/dist/leaflet.css';

function FollowLocation({ location, enabled }) {
    const map = useMap();
    useEffect(() => {
        if (enabled && location) map.setView([location.latitude, location.longitude], Math.max(map.getZoom(), 15));
    }, [location, enabled, map]);
    return null;
}

export default function LiveMap({ location, followLocation, riderLocations = [], currentUserId, connected, now = Date.now(), waypoints = [] }) {
    const valid = item => item && Number.isFinite(item.latitude) && Number.isFinite(item.longitude);
    const own = valid(location) ? [{ ...location, userId: 'self', name: 'You', recordedAt: location.timestamp }] : [];
    const riders = [...own, ...riderLocations.filter(item => valid(item) && String(item.userId) !== String(currentUserId))];
    return (
        <div className="live-map-container">
            <MapContainer center={[22.9734, 78.6569]} zoom={5} scrollWheelZoom className="live-map">
                <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
                    attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'} />
                <FollowLocation location={location} enabled={followLocation} />
                {riders.map(rider => {
                    const self = rider.userId === 'self';
                    const color = self ? '#2563eb' : getLocationColor(rider, now, connected);
                    const center = [rider.latitude, rider.longitude];
                    return (
                        <Fragment key={rider.userId}>
                            <Circle center={center} radius={Math.min(rider.accuracy || 0, 10000)} pathOptions={{ color, fillOpacity: 0.1, weight: 1 }} />
                            <CircleMarker center={center} radius={9} pathOptions={{ color: '#fff', fillColor: color, fillOpacity: 1, weight: 2 }}>
                                <Tooltip direction="top" permanent>{rider.name}</Tooltip>
                                <Popup>
                                    <strong>{rider.name}</strong>
                                    <p>{isLocationStale(rider, now) || (!self && !connected) ? 'Last-known position' : 'Recent measurement'}</p>
                                    <p>Measured: {formatLocationAge(rider.recordedAt, now)}</p>
                                    <p>Accuracy: {Math.round(rider.accuracy)} m</p>
                                </Popup>
                            </CircleMarker>
                        </Fragment>
                    );
                })}
                {waypoints.filter(valid).map(point => (
                    <CircleMarker key={point._id} center={[point.latitude, point.longitude]} radius={8}
                        pathOptions={{ color: '#fff', fillColor: point.kind === 'meetup' ? '#db2777' : '#0d9488', fillOpacity: 1 }}>
                        <Tooltip>{point.title}</Tooltip>
                        <Popup>{point.kind}: {point.title}</Popup>
                    </CircleMarker>
                ))}
            </MapContainer>
        </div>
    );
}
