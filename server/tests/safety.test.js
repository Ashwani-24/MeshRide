const { test } = require('node:test');
const assert = require('node:assert/strict');
const { distanceKm, evaluate, reliable } = require('../utils/separation');
const base = Date.now();
const position = (latitude, time = base, accuracy = 10) => ({ latitude, longitude: 77, accuracy, recordedAt: new Date(time) });

test('Haversine: same point and approximately 1.11 km per 0.01 degree latitude', () => {
    assert.equal(distanceKm(position(28), position(28)), 0);
    assert.ok(Math.abs(distanceKm(position(28), position(28.01)) - 1.112) < 0.01);
});
test('separation requires new measurements spanning 15 seconds', () => {
    const pending = evaluate({}, position(28), position(28.04), base);
    assert.equal(pending.status, 'monitoring');
    assert.equal(evaluate(pending, position(28), position(28.04), base + 16000).active, false);
    const active = evaluate(pending, position(28, base + 16000), position(28.04, base + 16000), base + 16000);
    assert.equal(active.active, true);
    assert.equal(active.status, 'separated');
    assert.equal(evaluate(active, position(28, base + 17000), position(28.005, base + 17000), base + 17000).active, false);
});
test('stale, missing, inaccurate and future measurements do not establish separation', () => {
    for (const p of [null, position(28, base - 31000), position(28, base, 101), position(28, base + 6000)]) {
        assert.equal(reliable(p, base), false);
        assert.equal(evaluate({}, p, position(28.04), base).status, 'uncertain');
    }
});
test('uncertainty cannot silently resolve an existing alert', () => {
    const result = evaluate({ active: true }, null, position(28.04), base);
    assert.equal(result.active, true);
    assert.equal(result.status, 'uncertain');
});
test('accuracy margin prevents a false threshold crossing', () => {
    const result = evaluate({}, position(28, base, 100), position(28.0275, base, 100), base);
    assert.equal(result.active, false);
    assert.equal(result.status, 'within');
});
