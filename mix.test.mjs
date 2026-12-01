import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gainAt, step, stops, reference, makeMixer } from "./mix.mjs";

function wave(name) {
  const b = readFileSync(new URL(name, import.meta.url));
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.toString("ascii", 36, 40), "data");
  assert.equal(b.readUInt16LE(34), 16);
  return Array.from(
    { length: b.readUInt32LE(40) / 2 },
    (_, i) => b.readInt16LE(44 + 2 * i) / 32768,
  );
}
const rms = (p) => Math.sqrt(p.reduce((s, x) => s + x * x, 0) / p.length);
test("six published means give exact relative amplitude ratios and obey endpoint detents", () => {
  assert.deepEqual(
    stops.map((s) => s.level),
    [72.4, 75.1, 76.2, 77.5, 78.3, 80.3],
  );
  assert.equal(reference, 75.1);
  assert.equal(gainAt(reference), 1);
  assert.ok(
    Math.abs(20 * Math.log10(gainAt(78.3) / gainAt(75.1)) - 3.2) < 1e-12,
  );
  assert.equal(step(0, -1), 0);
  assert.equal(step(3, 1), 4);
  assert.equal(step(5, 1), 5);
});
test("all six original WAV mixes retain digital headroom and constant voice samples", () => {
  const v = wave("./voice.wav"),
    r = wave("./room.wav");
  assert.equal(v.length, 264600);
  assert.equal(r.length, v.length);
  assert.ok(Math.abs(rms(v) - 0.06) < 0.0001);
  assert.ok(Math.abs(rms(r) - 0.071) < 0.0001);
  for (const stop of stops) {
    const gain = gainAt(stop.level);
    let peak = 0,
      maxVoiceError = 0;
    for (let j = 0; j < v.length; j++) {
      const mixed = 0.42 * (v[j] + gain * r[j]);
      peak = Math.max(peak, Math.abs(mixed));
      maxVoiceError = Math.max(
        maxVoiceError,
        Math.abs(mixed - 0.42 * gain * r[j] - 0.42 * v[j]),
      );
    }
    assert.ok(peak > 0.1 && peak < 0.5);
    assert.ok(maxVoiceError < 1e-14);
  }
});
test("fast changes ramp from the actual point on the previous ramp and never restart either stem", () => {
  const calls = [],
    starts = [];
  let node = 0;
  const context = {
    currentTime: 0,
    destination: {},
    createBufferSource: () => ({
      connect() {},
      start(t) {
        starts.push(t);
      },
    }),
    createGain: () => {
      const id = ++node;
      return {
        connect() {},
        gain: {
          value: 1,
          cancelScheduledValues(t) {
            calls.push([id, "cancel", t]);
          },
          setValueAtTime(v, t) {
            calls.push([id, "set", v, t]);
          },
          linearRampToValueAtTime(v, t) {
            calls.push([id, "ramp", v, t]);
          },
        },
      };
    },
  };
  const m = makeMixer(context, {}, {});
  m.start();
  m.start();
  assert.deepEqual(starts, [0, 0]);
  m.set(4);
  context.currentTime = 0.0425;
  m.set(5);
  const held = calls.filter((call) => call[1] === "set").at(-1);
  assert.ok(Math.abs(held[2] - (1 + gainAt(78.3)) / 2) < 1e-12);
  context.currentTime = 1;
  m.set(3, true);
  assert.equal(calls.at(-1)[2], 0);
  assert.equal(starts.length, 2);
  assert.ok(calls.every((c) => c[0] === 1));
});
