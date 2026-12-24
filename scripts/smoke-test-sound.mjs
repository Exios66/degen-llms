#!/usr/bin/env node
/**
 * Every place has a sound of its own, and only places with water in them have
 * waves. Also checks how screens cover a place and give it back.
 * scripts/test-sound-places.py listens to the result in a browser.
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");
const load = (rel) => import(pathToFileURL(path.join(docs, rel)).href);

let failed = 0;
let passed = 0;
const check = (ok, name) => { if (ok) passed += 1; else { failed += 1; console.error(`FAIL ${name}`); } };

const { AIRS, BEDS, SHOT_NAMES } = await load("js/ambience.js");
const { LOOP_NAMES, loopData, noiseData } = await load("js/ambience-loops.js");

/* ── Waves stay by the water ── */

const BY_THE_WATER = ["beach", "cabanas", "jungle", "party", "rave", "reef", "sundeck", "tubs"];
const wet = Object.keys(AIRS).filter((air) => Object.keys(AIRS[air].beds).some((bed) => BEDS[bed]?.water)).sort();
check(JSON.stringify(wet) === JSON.stringify(BY_THE_WATER), `only places on the water use water: ${wet}`);
const surf = Object.keys(AIRS).filter((air) => "surf" in AIRS[air].beds).sort();
check(JSON.stringify(surf) === JSON.stringify(["beach", "party", "rave", "sundeck"]), `only the beach has surf: ${surf}`);
for (const air of Object.keys(AIRS).filter((name) => !surf.includes(name))) {
  check(!AIRS[air].shots.some((shot) => ["splash", "gull"].includes(shot)) || wet.includes(air), `${air} has no splashes or gulls`);
}
// Noise that swells slowly is heard as surf, whatever it stands for.
for (const [name, bed] of Object.entries(BEDS)) {
  if (bed.water) continue;
  for (const [type, hz, , , rate, depth] of bed.noise ?? []) {
    check(depth <= 0.15 || rate > 8, `${name} (${type} ${hz} Hz) does not come and go like a wave`);
  }
}

/* ── Every place is complete ── */

for (const [name, { beds, shots, late = [], gap }] of Object.entries(AIRS)) {
  check(Object.keys(beds).length > 0 && Object.keys(beds).every((bed) => BEDS[bed]), `${name}: its beds exist`);
  check(shots.length >= 3 && [...shots, ...late].every((shot) => SHOT_NAMES.includes(shot)), `${name}: its sounds exist`);
  check(gap[0] > 0 && gap[1] > gap[0], `${name}: its sounds have a pace`);
}
const used = new Set(Object.values(AIRS).flatMap(({ shots, late = [] }) => [...shots, ...late]));
for (const shot of SHOT_NAMES) check(used.has(shot), `${shot} is heard somewhere`);
for (const bed of Object.keys(BEDS)) {
  check(Object.values(AIRS).some(({ beds }) => bed in beds), `the ${bed} bed is heard somewhere`);
  for (const [loop] of BEDS[bed].loops ?? []) check(LOOP_NAMES.includes(loop), `${bed}: the ${loop} loop exists`);
}
const recipes = Object.entries(AIRS).map(([name, air]) => [name, JSON.stringify([air.beds, [...air.shots].sort(), Boolean(air.bass)])]);
for (const [name, recipe] of recipes) check(recipes.filter(([, other]) => other === recipe).length === 1, `${name} sounds like nowhere else`);

for (const name of LOOP_NAMES) {
  const { data, rate } = loopData(name);
  const power = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
  check(Math.abs(power - 0.1) < 0.002 && data.every(Number.isFinite), `${name} is as loud as the other loops`);
  const steps = [];
  for (let i = 1; i < data.length; i += 1) steps.push(Math.abs(data[i] - data[i - 1]));
  steps.sort((a, b) => a - b);
  check(Math.abs(data[0] - data.at(-1)) <= steps.at(-1), `${name} joins its own beginning without a click`);
  check(data.length / rate > 5, `${name} is long enough not to be noticed coming round`);
}

{
  const { data, rate } = noiseData();
  check(data.length / rate >= 11, "the noise under the surf and the engines does not come round every other second");
  const power = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
  check(Math.abs(power - 1 / Math.sqrt(3)) < 0.01, "the noise is as loud as the beds expect");
}

/* ── Rooms and screens ── */

const { ROOMS } = await load("rpg/js/systems/AudioManager.js");
const rooms = readdirSync(path.join(docs, "rpg/js/data/maps")).filter((file) => file.endsWith(".json") && file !== "index.json").map((file) => file.slice(0, -5));
check(rooms.length === 33, `the walk has 33 rooms (${rooms.length})`);
for (const room of rooms) check(AIRS[ROOMS[room]?.air], `${room} has a sound of its own`);
const airs = Object.values(ROOMS).map((room) => room.air);
check(new Set(airs).size === airs.length, `no two rooms share a sound: ${airs.filter((air, i) => airs.indexOf(air) !== i)}`);
for (const [room, { air }] of Object.entries(ROOMS)) {
  if (surf.includes(air)) check(["mandalay_beach", "beach_club", "rave_stage", "cabana_row"].includes(room), `${room} is on the beach, so it may have surf`);
}

const { soundFor } = await load("js/ui/venue-art.js");
const VIEWS = {
  "title-intro": "street", "blackjack-play": "cards", "holdem-play": "cards", roulette: "wheel", craps: "dice", "slots-play": "machines", sportsbook: "sports",
  "fight-night": "arena", "trading-desk": "trading", lottery: "lottery", "arcade-menu": "arcade", "horse-racing": "track", "horse-stables": "stable", dressage: "ring", jumper: "ring",
  "high-limit-salon": "salon", "foundation-room": "members", "gentlemans-club": "velvet", "spa-menu": "spa", "hotel-lobby": "lobby", "hotel-hallway": "hall", "hotel-room": "hush",
  "hotel-dining": "dining", "mall-lobby": "shops", "bar-select": "bar", cashier: "cage", "bank-account": "cage", "strip-limo": "limo", "pool-complex": "beach", "pool-reef": "reef",
};
for (const [view, air] of Object.entries(VIEWS)) check(soundFor(view)?.[1].air === air && AIRS[air], `${view} sounds like ${air}, not ${soundFor(view)?.[1].air}`);
for (const view of ["stake-tier", "stats", "odds-room", "casino-guide"]) check(soundFor(view) === null, `${view} belongs to no place`);
check(soundFor("floor", { floor: "Slot Machines" })[1].air === "machines" && soundFor("floor")[1].air === "floor", "each casino floor has its own sound");

/* ── Going in and out, on a context that only keeps count ── */

const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const sources = [];
const node = (extra = {}) => ({ gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), playbackRate: param(), connect: (to) => to, disconnect() {}, start() { sources.push(this); }, stop() { this.stopped = true; }, ...extra });
globalThis.AudioContext = class {
  constructor() { this.state = "suspended"; this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); globalThis.desk = this; }
  createBuffer(_c, length) { const data = new Float32Array(length); return { duration: length / 8000, getChannelData: () => data }; }
  async resume() { this.state = "running"; this.onstatechange?.(); }
  async suspend() { this.state = "suspended"; this.onstatechange?.(); }
};
let refused = 0;
const accept = globalThis.AudioContext.prototype.resume;
globalThis.AudioContext.prototype.resume = function resume() { refused -= 1; return refused >= 0 ? new Promise(() => {}) : accept.call(this); };
for (const kind of ["Gain", "DynamicsCompressor", "Convolver", "Oscillator", "BufferSource", "BiquadFilter", "StereoPanner"]) globalThis.AudioContext.prototype[`create${kind}`] = () => node({ kind });
const listeners = {};
globalThis.window = { addEventListener: (type, run) => { listeners[type] = run; }, removeEventListener() {} };
globalThis.document = { addEventListener() {}, hidden: false };

const sound = await load("js/sound.js");
const now = () => { const { band, air } = sound.nowPlaying(); return `${band}/${air}`; };
const steadyLeft = () => sources.filter((s) => s.loop && !s.stopped).length;
sound.setScene("strip", { air: "street" });
sound.armSound();
check(now() === "null/null", "nothing plays before the first tap");
// A browser takes a finger for a gesture when it lifts, not when it lands.
refused = 1;
listeners.pointerdown();
await new Promise((resolve) => { setTimeout(resolve, 0); });
check(now() === "null/null" && listeners.pointerup && listeners.click && listeners.keydown, "a refused gesture is followed by another try");
listeners.pointerup();
await new Promise((resolve) => { setTimeout(resolve, 200); });
check(now() === "strip/street", `the place starts with the first tap (${now()})`);

const before = steadyLeft();
sound.setScene("pool");
check(now() === "pool/beach", "walking to the beach");
check(steadyLeft() === 2, `the street is switched off and only the surf runs (${before} then ${steadyLeft()})`);
sound.setScene("casino", { air: "floor" });
check(now() === "casino/floor" && steadyLeft() === 0, "the surf is switched off at the casino door");

const pool = sound.coverScene("pool", { air: "beach" });
check(now() === "pool/beach", "a pool opened from the casino sounds like the pool");
const bar = sound.coverScene("lounge", { air: "bar" });
check(now() === "lounge/bar", "a bar opened from the pool sounds like the bar");
bar.lift();
check(now() === "pool/beach", "leaving the bar goes back to the pool");
pool.change("water", { air: "reef" });
check(now() === "water/reef", "moving along the pool deck");
sound.setScene("hotel", { air: "lobby" });
check(now() === "water/reef", "a change underneath waits until the screen closes");
pool.lift();
pool.lift();
check(now() === "hotel/lobby", "closing the pool leaves no waves behind");

sound.hushScene(true);
check(now() === "null/null", "a game with its own music silences the room");
sound.hushScene(false);
sound.hushScene(false);
check(now() === "hotel/lobby", "and gives it back");

const wheel = sound.roll();
check(steadyLeft() > 0, "a wheel rolls");
sound.setScene("casino", { air: "cards" });
await new Promise((resolve) => { setTimeout(resolve, 0); });
check(!sources.some((s) => s.loop && !s.stopped && s.playbackRate.value === 0), "a wheel stops when its room is left");
wheel();

await globalThis.desk.suspend();
sound.setScene("strip", { air: "street" });
check(now() === "casino/cards", "nothing changes while the page is asleep");
await globalThis.desk.resume();
check(now() === "strip/street", "the right place is heard when the page wakes");
sound.setScene(null);
check(now() === "null/null" && steadyLeft() === 0, "silence leaves nothing running");

/* ── Loops written on another thread ── */

const tick = (ms = 200) => new Promise((resolve) => { setTimeout(resolve, ms); });
sound.setScene("casino", { air: "floor" });
await tick();
let hand = null;
let sent = 0;
globalThis.Worker = class { constructor(url) { check(String(url).endsWith("/js/ambience-worker.js"), "the loops are written by their own worker"); hand = (data) => this.onmessage({ data }); sent += 1; } terminate() { this.done = true; } };
sound.setScene("lounge", { air: "members" });
await tick();
check(now() === "lounge/members" && sound.nowPlaying().layers === 2, `a room opens before its loops are written (${sound.nowPlaying().layers} layers)`);
hand({ name: "fire", data: new Float32Array(800), rate: 8000 });
check(sound.nowPlaying().layers === 3, "and each layer starts when its loop arrives");
sound.setScene("casino", { air: "arcade" });
await tick();
sound.setScene(null);
hand({ name: "cabinets", data: new Float32Array(800), rate: 8000 });
check(steadyLeft() === 0, "a loop that arrives after the player has left starts nothing");
sound.setScene("casino", { air: "arcade" });
await tick();
check(sound.nowPlaying().layers === 5, `a loop written once is kept (${sound.nowPlaying().layers} layers)`);
sound.setScene("casino", { air: "sports" });
await tick();
const partly = sound.nowPlaying().layers;
hand(null);
check(partly < 5 && sound.nowPlaying().layers === 5 && sent === 1, `what the other thread did not write is written here (${partly} then ${sound.nowPlaying().layers} layers)`);
sound.setScene(null);
delete globalThis.Worker;

/* ── The engine of the Strip Drive ── */

const { StripDrive } = await load("rpg/js/systems/vegas-strip-drive.js");
const fx = new Proxy({}, { get: () => () => {} });
const drive = () => new StripDrive({ fx, sound: () => {}, width: 880, height: 550 });
const engines = () => sources.filter((s) => s.kind === "Oscillator" && s.engine && !s.stopped).length;
globalThis.AudioContext.prototype.createOscillator = () => node({ kind: "Oscillator", engine: true });
const HELD = { up: true, right: true, axis: 0 };
let game = drive();
game.begin();
check(engines() === 2, `the engine starts with the meter (${engines()} notes)`);
for (let i = 0; i < 120 * 90 && !game.over; i += 1) game.step(1 / 120, HELD);
check(game.over && engines() === 0, `the engine is off when the drive is over (${engines()} notes left)`);
game = drive();
game.suspend(true);
game.suspend(false);
game.begin();
check(engines() === 2, `pausing in the count-in leaves no second engine running (${engines()} notes)`);
game.dispose();
check(engines() === 0, "and it is off when the cabinet closes");

console.log(failed ? `${failed} of ${passed + failed} sound checks failed` : `Sound: ${passed} checks passed`);
process.exit(failed ? 1 : 0);
