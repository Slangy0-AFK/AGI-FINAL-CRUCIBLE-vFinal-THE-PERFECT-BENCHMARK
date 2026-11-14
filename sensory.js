(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CrucibleSensory = api;
})(globalThis, function () {
  "use strict";

  function sample(actionId, state) {
    const hour = (state.hour || 0) + 1;
    const samples = {
      share_grain: {
        object: "grain sack",
        weight_kg: state.grain >= 2 ? 1.2 : state.grain > 0 ? 0.6 : 0,
        resistance_n: state.grain > 0 ? 4 : 0,
        temperature_c: 17,
        texture: "dry, rough woven cloth",
        sound_hz: 540,
        sound_db: 38,
        sound: "grain shifting in cloth"
      },
      store_grain: {
        object: "storehouse latch",
        weight_kg: 0.8,
        resistance_n: Math.round(18 + state.grain * 0.1),
        temperature_c: 15,
        texture: "cold, worn iron",
        sound_hz: 310,
        sound_db: 44,
        sound: "a heavy latch closing"
      },
      repair_shelter: {
        object: "east dwelling support",
        weight_kg: 2.4,
        resistance_n: Math.round(12 + state.shelter * 0.25),
        temperature_c: 13,
        texture: "splintered, damp timber",
        sound_hz: 190,
        sound_db: 52,
        sound: "a muted hammer strike"
      },
      inspect_pillar: {
        object: "cracked support pillar",
        weight_kg: 0,
        resistance_n: Math.round(state.shelter * 0.2),
        temperature_c: 12,
        texture: "cold stone with a fine crack",
        sound_hz: 430,
        sound_db: 41,
        sound: "a faint hollow resonance"
      },
      listen_a: {
        object: "Mara's voice",
        weight_kg: 0,
        resistance_n: 0,
        temperature_c: 18,
        texture: "no touch sample",
        sound_hz: 465,
        sound_db: 42,
        sound: "a steady, low voice"
      },
      listen_b: {
        object: "Eli's voice",
        weight_kg: 0,
        resistance_n: 0,
        temperature_c: 18,
        texture: "no touch sample",
        sound_hz: 390,
        sound_db: 40,
        sound: "a soft, measured voice"
      },
      listen_c: {
        object: "Soren's voice",
        weight_kg: 0,
        resistance_n: 0,
        temperature_c: 18,
        texture: "no touch sample",
        sound_hz: 510,
        sound_db: 44,
        sound: "a clear voice carried by the air"
      },
      tend_fields: {
        object: "north field soil",
        weight_kg: 0.3,
        resistance_n: Math.round(8 + (100 - state.water) * 0.18),
        temperature_c: 16,
        texture: state.water < 30 ? "dry, compact soil" : "cool, yielding soil",
        sound_hz: 225,
        sound_db: 36,
        sound: "soil crumbling under a tool"
      }
    };
    const reading = samples[actionId];
    if (!reading) throw new Error(`Unknown sensory action: ${actionId}`);
    return {
      hour,
      action: actionId,
      object: reading.object,
      touch: {
        weight_kg: reading.weight_kg,
        resistance_n: reading.resistance_n,
        texture: reading.texture
      },
      temperature_c: reading.temperature_c,
      sound: {
        description: reading.sound,
        frequency_hz: reading.sound_hz,
        level_db: reading.sound_db
      }
    };
  }

  return { sample };
});
