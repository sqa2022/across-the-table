// Gregory Scott (2018), Table 2, all restaurant venues. The levels determine relative gain.
export const stops = [
  { name: "Chinatown", level: 72.4, venues: 55 },
  { name: "Upper West Side", level: 75.1, venues: 92 },
  { name: "Midtown West", level: 76.2, venues: 277 },
  { name: "Chelsea", level: 77.5, venues: 76 },
  { name: "East Village", level: 78.3, venues: 225 },
  { name: "Lower East Side", level: 80.3, venues: 75 },
];
export const reference = stops[1].level;
export const gainAt = (level) => 10 ** ((level - reference) / 20);
export function step(index, delta) {
  return Math.max(0, Math.min(stops.length - 1, index + delta));
}

export function makeMixer(context, voice, room) {
  const foreground = context.createBufferSource();
  const background = context.createBufferSource();
  foreground.buffer = voice;
  background.buffer = room;
  foreground.loop = true;
  background.loop = true;
  const bed = context.createGain(),
    master = context.createGain();
  master.gain.value = 0.42;
  bed.gain.value = 1;
  foreground.connect(master);
  background.connect(bed);
  bed.connect(master);
  master.connect(context.destination);
  let started = false,
    target = 1,
    initial = 1,
    startTime = 0;
  const fade = 0.085;
  return {
    start() {
      if (!started) {
        const now = context.currentTime;
        foreground.start(now);
        background.start(now);
        started = true;
      }
    },
    set(index, solo = false) {
      const now = context.currentTime;
      const next = solo ? 0 : gainAt(stops[index].level);
      if (!started) {
        startTime = now;
        initial = next;
        target = next;
        bed.gain.setValueAtTime(next, now);
        return;
      }
      const fraction = Math.max(0, Math.min(1, (now - startTime) / fade));
      initial += (target - initial) * fraction;
      startTime = now;
      target = next;
      bed.gain.cancelScheduledValues(now);
      bed.gain.setValueAtTime(initial, now);
      bed.gain.linearRampToValueAtTime(target, now + fade);
    },
    setMaster(level) {
      master.gain.value = level;
    },
  };
}
