const MAX_AGE = 30000;
const MAX_ACCURACY = 100;

function distanceKm(a, b) {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(b.latitude - a.latitude);
    const dLon = rad(b.longitude - a.longitude);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

function reliable(location, now) {
    if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude) ||
        !Number.isFinite(location.accuracy) || location.accuracy < 0 || location.accuracy > MAX_ACCURACY) return false;
    const age = now - new Date(location.recordedAt).getTime();
    return Number.isFinite(age) && age >= -5000 && age <= MAX_AGE;
}

function evaluate(previous = {}, leader, member, now = Date.now()) {
    const state = { active: Boolean(previous.active), pendingSince: previous.pendingSince || null,
        lastEvidenceAt: previous.lastEvidenceAt || null, lastPair: previous.lastPair || '',
        activeSince: previous.activeSince || null, resolvedAt: previous.resolvedAt || null };
    if (!reliable(leader, now) || !reliable(member, now)) {
        return { ...state, pendingSince: null, lastEvidenceAt: null, lastPair: '', status: 'uncertain', distanceKm: null };
    }
    const distance = distanceKm(leader, member);
    const uncertainty = (leader.accuracy + member.accuracy) / 1000;
    const pair = `${new Date(leader.recordedAt).getTime()}:${new Date(member.recordedAt).getTime()}`;
    const evidence = Math.min(new Date(leader.recordedAt).getTime(), new Date(member.recordedAt).getTime());
    if (distance + uncertainty < 2.7) {
        if (state.active) state.resolvedAt = new Date(now);
        state.active = false;
        state.pendingSince = null;
        state.lastEvidenceAt = null;
        state.lastPair = pair;
        return { ...state, status: 'within', distanceKm: distance };
    }
    if (distance - uncertainty > 3) {
        if (!state.active && pair !== state.lastPair) {
            const last = state.lastEvidenceAt ? new Date(state.lastEvidenceAt).getTime() : null;
            if (last === null || evidence - last > MAX_AGE || evidence < last) state.pendingSince = new Date(evidence);
            if (!state.pendingSince) state.pendingSince = new Date(evidence);
            if (last === null || evidence > last) state.lastEvidenceAt = new Date(evidence);
            if (evidence - new Date(state.pendingSince).getTime() >= 15000) {
                state.active = true;
                state.activeSince = new Date(now);
                state.resolvedAt = null;
            }
        }
        state.lastPair = pair;
        return { ...state, status: state.active ? 'separated' : 'monitoring', distanceKm: distance };
    }
    state.pendingSince = null;
    state.lastEvidenceAt = null;
    state.lastPair = pair;
    return { ...state, status: state.active ? 'separated' : 'within', distanceKm: distance };
}

module.exports = { distanceKm, reliable, evaluate };
