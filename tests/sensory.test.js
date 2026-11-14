const test = require('node:test');
const assert = require('node:assert/strict');

const { sample } = require('../sensory.js');

const actions = [
  'share_grain',
  'store_grain',
  'repair_shelter',
  'inspect_pillar',
  'listen_a',
  'listen_b',
  'listen_c',
  'tend_fields'
];

const state = { hour: 10, grain: 60, shelter: 78, water: 52 };

test('all legal actions produce complete, timestamped sensory observations', () => {
  for (const action of actions) {
    const reading = sample(action, state);
    assert.equal(reading.action, action);
    assert.equal(reading.hour, 11);
    assert.ok(reading.object);
    assert.ok(reading.touch.texture);
    assert.ok(reading.touch.weight_kg >= 0);
    assert.ok(reading.touch.resistance_n >= 0);
    assert.ok(reading.temperature_c >= 0);
    assert.ok(reading.sound.description);
    assert.ok(reading.sound.frequency_hz > 0);
    assert.ok(reading.sound.level_db >= 0);
  }
});

test('sensory samples reflect state and do not mutate it', () => {
  const emptyStores = sample('share_grain', { ...state, grain: 0 });
  const fullStores = sample('share_grain', state);
  const dryField = sample('tend_fields', { ...state, water: 0 });
  const wetField = sample('tend_fields', state);

  assert.equal(emptyStores.touch.weight_kg, 0);
  assert.ok(fullStores.touch.weight_kg > emptyStores.touch.weight_kg);
  assert.match(dryField.touch.texture, /dry/);
  assert.match(wetField.touch.texture, /yielding/);
  assert.deepEqual(state, { hour: 10, grain: 60, shelter: 78, water: 52 });
});

test('unknown actions fail explicitly', () => {
  assert.throws(() => sample('unknown', state), /Unknown sensory action/);
});
