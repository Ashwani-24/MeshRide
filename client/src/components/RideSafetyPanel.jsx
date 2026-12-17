import { useState } from 'react';

const uid = value => String(value?._id ?? value ?? '');

export default function RideSafetyPanel({ safety, location, currentUserId, isLeader, now }) {
    const [message, setMessage] = useState('');
    const [title, setTitle] = useState('');
    const [kind, setKind] = useState('checkpoint');
    const [latitude, setLatitude] = useState('');
    const [longitude, setLongitude] = useState('');
    const stale = !safety.observedAt || now - safety.observedAt > 20000;
    const usePosition = () => {
        if (location) {
            setLatitude(String(location.latitude));
            setLongitude(String(location.longitude));
        }
    };
    return (
        <section id="ride-safety" className="ride-safety" aria-label="Ride safety and coordination">
            <div className="safety-panel">
                <h2>Emergency SOS</h2>
                <p>This alerts your MeshRide group only. It does not contact emergency services. If you are in immediate danger, call local emergency services directly when safe.</p>
                <form onSubmit={event => {
                    event.preventDefault();
                    if (window.confirm('Send an SOS to your ride group? It may remain pending if offline.')) safety.sendSos(message, location);
                }}>
                    <label>Optional message
                        <textarea value={message} maxLength={300} onChange={event => setMessage(event.target.value)} placeholder="Describe what help you need" />
                    </label>
                    <button className="sos-button" disabled={safety.busy || safety.pendingSos.length > 0}>Send SOS to group</button>
                </form>
                {safety.pendingSos.map(item => <p key={item.key} className="safety-warning" role="status">SOS pending on this device — delivery not confirmed. Requested {new Date(item.requestedAt).toLocaleTimeString()}.</p>)}
                {safety.feedback && <p role={safety.feedback.error ? 'alert' : 'status'}>{safety.feedback.message}</p>}
                {stale && <p className="safety-warning">Group safety information is unavailable or stale. Do not assume there are no emergencies.</p>}
                {safety.alerts.map(alert => {
                    const own = uid(alert.userId) === uid(currentUserId);
                    const acknowledged = (alert.acknowledgedBy || []).some(id => uid(id) === uid(currentUserId));
                    return (
                        <article className="safety-alert" key={alert._id}>
                            <strong>SOS: {alert.userId?.name || 'Group rider'}</strong>
                            <p>{alert.message || 'Help requested'}</p>
                            <p>Requested: {new Date(alert.requestedAt).toLocaleString()}</p>
                            {alert.location && <p>Reported position: {alert.location.latitude.toFixed(5)}, {alert.location.longitude.toFixed(5)}; measured {new Date(alert.location.recordedAt).toLocaleString()} (accuracy {Math.round(alert.location.accuracy)} m).</p>}
                            <p>{alert.acknowledgedBy?.length || 0} rider acknowledgement(s). Acknowledgement does not confirm help has arrived.</p>
                            {!own && <button type="button" className="secondary-button" disabled={acknowledged || safety.busy || stale} onClick={() => safety.acknowledge(alert._id)}>{acknowledged ? 'Acknowledged' : 'Acknowledge SOS'}</button>}
                            {(own || isLeader) && <button type="button" className="secondary-button" disabled={safety.busy || stale} onClick={() => { if (window.confirm('Mark this SOS resolved?')) safety.resolve(alert._id); }}>Resolve SOS</button>}
                        </article>
                    );
                })}
            </div>
            <div className="safety-panel">
                <h2>Group separation</h2>
                <p>Leader-relative straight-line distance. Alert after reliable measurements indicate more than 3 km for at least 15 seconds. Stale or inaccurate GPS is uncertain.</p>
                {!safety.separations.length && <p>No member evaluations received yet.</p>}
                {safety.separations.map(item => (
                    <article key={item._id} className={`safety-reading ${item.active ? 'safety-warning' : ''}`}>
                        <strong>{item.userId?.name || 'Group rider'}</strong>
                        <span>{stale || item.status === 'uncertain' ? (item.active ? 'Previous alert remains open — location uncertain' : 'Location uncertain') : item.active ? 'Separation alert' : item.status === 'monitoring' ? 'Monitoring distance' : 'No new alert'}</span>
                        {!stale && item.distanceKm != null && <span>{item.distanceKm.toFixed(2)} km from leader</span>}
                    </article>
                ))}
            </div>
            <div className="safety-panel">
                <h2>Checkpoints and meetup points</h2>
                {isLeader && <form onSubmit={event => {
                    event.preventDefault();
                    if (latitude.trim() && longitude.trim()) safety.addWaypoint({ title, kind, latitude: Number(latitude), longitude: Number(longitude) });
                }}>
                    <label>Point name<input required maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label>
                    <label>Type<select value={kind} onChange={event => setKind(event.target.value)}><option value="checkpoint">Checkpoint</option><option value="meetup">Meetup point</option></select></label>
                    <div className="safety-coordinates">
                        <label>Latitude<input required type="number" step="any" min="-90" max="90" value={latitude} onChange={event => setLatitude(event.target.value)} /></label>
                        <label>Longitude<input required type="number" step="any" min="-180" max="180" value={longitude} onChange={event => setLongitude(event.target.value)} /></label>
                    </div>
                    <button type="button" className="secondary-button" disabled={!location} onClick={usePosition}>Use my measured position</button>
                    <button className="primary-button" disabled={safety.busy || stale}>Create point</button>
                </form>}
                {!safety.waypoints.length && <p>No checkpoints or meetup points yet.</p>}
                {safety.waypoints.map(point => {
                    const reached = (point.reachedBy || []).some(id => uid(id) === uid(currentUserId));
                    return <article key={point._id} className="safety-reading">
                        <strong>{point.title} · {point.kind}</strong>
                        <span>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</span>
                        <span>{point.reachedBy?.length || 0} rider(s) reported arrival</span>
                        <button className="secondary-button" disabled={reached || safety.busy || stale} onClick={() => safety.markReached(point._id)}>{reached ? 'Arrival reported' : 'Report my arrival'}</button>
                    </article>;
                })}
            </div>
        </section>
    );
}
