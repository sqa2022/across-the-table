import { stops, step, makeMixer } from "./mix.mjs";
const get = (id) => document.getElementById(id);
const dial = get("dial");
let state = 1,
  ctx,
  mixer = null,
  playing = false,
  busy = false;
for (const [i, s] of stops.entries()) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = s.name;
  b.addEventListener("click", () => choose(i));
  get("places").append(b);
}
function choose(index) {
  state = index;
  const s = stops[index];
  get("position").textContent =
    "Dial " + String(index + 1).padStart(2, "0") + " / 06";
  get("neighborhood").textContent = s.name;
  get("mean").textContent =
    s.level.toFixed(1) + " dBA study mean · " + s.venues + " restaurants";
  dial.style.setProperty("--turn", -120 + index * 48 + "deg");
  dial.setAttribute("aria-valuenow", String(index + 1));
  dial.setAttribute(
    "aria-valuetext",
    s.name + ", " + s.level.toFixed(1) + " dBA in the study",
  );
  get("previous").disabled = index === 0;
  get("next").disabled = index === stops.length - 1;
  [...get("places").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i === index)),
  );
  if (mixer) mixer.set(state, get("solo").checked);
}
get("previous").addEventListener("click", () => choose(step(state, -1)));
get("next").addEventListener("click", () => choose(step(state, 1)));
get("solo").addEventListener("change", () => {
  if (mixer) mixer.set(state, get("solo").checked);
});
dial.addEventListener("keydown", (e) => {
  const choice = {
    ArrowRight: step(state, 1),
    ArrowUp: step(state, 1),
    ArrowLeft: step(state, -1),
    ArrowDown: step(state, -1),
    Home: 0,
    End: stops.length - 1,
  };
  if (Object.hasOwn(choice, e.key)) {
    e.preventDefault();
    choose(choice[e.key]);
  }
});
let origin = null;
dial.addEventListener("pointerdown", (e) => {
  dial.focus();
  dial.setPointerCapture(e.pointerId);
  origin = [e.clientX, e.clientY, state];
});
dial.addEventListener("pointermove", (e) => {
  if (!origin) return;
  const distance = e.clientX - origin[0] + origin[1] - e.clientY;
  const next = step(origin[2], Math.round(distance / 18));
  if (next !== state) choose(next);
});
dial.addEventListener("lostpointercapture", () => {
  origin = null;
});
async function loadStem(name) {
  const res = await fetch("./" + name);
  if (!res.ok) throw new Error("Unable to load the audio.");
  return ctx.decodeAudioData(await res.arrayBuffer());
}
get("toggle").addEventListener("click", async () => {
  if (busy) return;
  busy = true;
  const button = get("toggle");
  button.disabled = true;
  try {
    if (playing) {
      await ctx.suspend();
      playing = false;
    } else {
      ctx ??= new AudioContext();
      await ctx.resume();
      if (!mixer) {
        get("status").textContent = "Loading the two audio tracks…";
        const [voice, room] = await Promise.all([
          loadStem("voice.wav"),
          loadStem("room.wav"),
        ]);
        mixer = makeMixer(ctx, voice, room);
        mixer.set(state, get("solo").checked);
        mixer.start();
      }
      playing = true;
    }
    button.textContent = playing ? "Pause listening" : "Resume listening";
    get("status").textContent = playing
      ? "Playing · the voice continues across dial changes."
      : "Paused.";
  } catch (e) {
    get("status").textContent = e.message;
  } finally {
    button.disabled = false;
    busy = false;
  }
});
choose(state);
