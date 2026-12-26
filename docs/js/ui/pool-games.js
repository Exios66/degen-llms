/** The four games on the pool deck. Each returns `{ stage, side, onKey }` for the overlay to place. */
import { fmtChips } from "../core.js";
import { secureRandom } from "../secure-random.js";
import {
  POOL_PRICES, RAVE_MOVES, RAVE_ROUNDS, RING_TARGETS, SHARK_SPECIES, SWELLS,
  ensurePoolComplex, finishWave, photographShark, playRingToss, raveSequence, ringChance, startRaveDance, startWave, submitRaveMove,
} from "../pool-complex.js";
import { reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { fishArt, fishPicture, raveScene, reefScene, ringScene } from "./pool-art.js";
import { outcomeNote, speaker } from "./resort-kit.js";
import { el } from "./shell.js";
import { celebrate } from "./table-kit.js";
import { choicePills, venueOdds } from "./venue-kit.js";
import { setArt, setPhoto } from "./venue-sets.js";
import { FLIGHT, Toss } from "./ring-motion.js";
import { createRingPainter } from "./ring-toss-2d.js";
import { enliven } from "./living-still.js";
import { mountWavePool } from "./wave-pool-view.js";

const place = (node, x, y, scale = 1, turn = 0) => node?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${scale})`);
const shape = (root, name) => root.querySelector?.(`.${name}`) ?? null;
const picture = (html, label) => el("div", { className: "pool-picture", role: "img", "aria-label": label, innerHTML: html });

/** The still behind a scene's moving parts, and the life in it. */
function backdrop(stage, id, host) {
  const still = setPhoto(id);
  still.loading = "eager";
  stage.prepend?.(still);
  enliven(stage, id, setArt(id), host);
  return still;
}

/** A note that announces the latest result and keeps its place in the layout. */
function resultLine(idle) {
  const node = el("div", { className: "pool-result" }, [outcomeNote(null, idle)]);
  node.show = (result) => node.replaceChildren(outcomeNote(result, idle));
  return node;
}

function cheer(result, cost) {
  if (!result.payout) sfx("lose");
  else if (result.payout > cost) celebrate(result.payout >= cost * 4 ? "big" : "small");
  else sfx("push");
}

/* Wave pool */

/** Milliseconds between the lights: the bigger the swell, the faster it comes. */
export const SWELL_BEATS = { ripple: 640, roller: 560, giant: 490 };
const WINDOW = { perfect: 105, good: 270 };

export function waveGame(host) {
  const stage = picture("", "The wave pool, with you floating in a rubber ring");
  const pool = mountWavePool(stage, host);
  const lights = el("div", { className: "beat-lights", "aria-hidden": "true" });
  const call = el("p", { className: "stage-call", role: "status" });
  const result = resultLine("Press Jump as the crest reaches your ring. Every light is one beat.");
  const lou = speaker("lifeguard_lou", "Lou, lifeguard", "Watch the lights, not the wave. Jump on the last one.");
  const button = el("button", { type: "button", className: "btn primary big", onclick: () => (ride ? jump() : start()) });
  let ride = null;

  const label = () => {
    const owed = ensurePoolComplex(host.session).waveRide;
    button.textContent = ride ? "Jump" : owed ? "Ride the wave you paid for" : `Ride a wave, ${fmtChips(POOL_PRICES.wave)}`;
    button.classList.toggle("is-hot", Boolean(ride));
  };

  function start() {
    const res = startWave(host.session);
    host._paid();
    if (!res.ok) { sfx("error"); result.show(res); return; }
    const swell = SWELLS.find((entry) => entry.id === res.ride.swell);
    const beat = SWELL_BEATS[swell.id];
    ride = { ...res.ride, due: res.ride.beat * beat, began: performance.now(), beats: 0, done: false };
    lights.classList.remove("is-over");
    call.textContent = `${swell.label}: perfect pays ${fmtChips(swell.perfect)}`;
    lights.replaceChildren(...Array.from({ length: ride.beat }, (_, i) => el("i", { className: i === ride.beat - 1 ? "is-jump" : "" })));
    label();
    sfx("push");
    // The crest stands in the ring on the last light, so watching the water is as good as counting.
    pool.send(swell.id, ride.due / 1000);
    host._loop(() => {
      const t = performance.now() - ride.began;
      const beats = Math.min(ride.beat, Math.floor(t / beat));
      while (ride.beats < beats) { lights.children[ride.beats]?.classList.add("is-lit"); ride.beats += 1; sfx("tick"); }
      if (!ride.done && t > ride.due + WINDOW.good) land("miss");
      return !(ride.done && performance.now() - ride.doneAt > 1250) || finish();
    });
  }

  function jump() {
    // The second half of a double click on the ticket is not a jump.
    if (ride.done || performance.now() - ride.began < 350) return;
    const off = Math.abs(performance.now() - ride.began - ride.due);
    land(off <= WINDOW.perfect ? "perfect" : off <= WINDOW.good ? "good" : "miss");
  }

  function land(grade) {
    Object.assign(ride, { done: true, doneAt: performance.now(), grade, result: finishWave(host.session, grade) });
    host.hooks.onPersist?.();
    pool.leap(grade, (ride.began + ride.due - ride.doneAt) / 1000);
    button.disabled = true;
    lights.classList.add("is-over");
    call.textContent = { perfect: "Perfect", good: "Good", miss: performance.now() - ride.began < ride.due ? "Too early" : "Too late" }[grade];
    sfx(grade === "miss" ? "back" : "gate");
  }

  function finish() {
    const res = ride.result;
    ride = null;
    button.disabled = false;
    result.show(res);
    lou.say(res.payout ? "The judges liked that one." : "Everybody drinks a little of the pool sooner or later.", res.payout > 0);
    cheer(res, POOL_PRICES.wave);
    host._paid();
    label();
    return false;
  }

  label();
  stage.addEventListener("pointerdown", () => { if (ride) jump(); });
  stage.append?.(lights, call);
  return {
    stage,
    side: [lou, button, result, el("div", { className: "pool-paylist" }, [
      el("h2", { textContent: "What the judges pay" }),
      el("ul", {}, SWELLS.map((s) => el("li", {}, [el("span", { textContent: s.label }), el("span", { textContent: `Good ${fmtChips(s.good)}` }), el("strong", { textContent: `Perfect ${fmtChips(s.perfect)}` })]))),
    ]), venueOdds("pool")],
    onKey: (e) => {
      if (e.key !== " " || e.repeat || (!ride && document.activeElement?.tagName === "BUTTON")) return false;
      if (ride) jump(); else start();
      return true;
    },
  };
}

/* Ring toss */

const STAKES = [10, 25, 50, 100, 250];
const AIM_BAND = { true: 0.055, near: 0.16 };
const AIM_WORDS = { true: "Dead on", near: "A little off", wide: "Well wide" };

export function ringGame(host) {
  const stage = picture(ringScene(), "Three targets on the water: a tube, a lifeguard tower and a cabana post");
  const still = backdrop(stage, "pool-ring", host);
  const toss = new Toss(1 + Math.floor(secureRandom() * 900));
  const needle = el("i", { className: "aim__needle" });
  const bands = el("div", { className: "aim__bands" });
  const meter = el("div", { className: "aim", "aria-hidden": "true" }, [bands, needle]);
  const windText = el("span");
  const vane = el("i", { className: "aim__vane", "aria-hidden": "true", innerHTML: '<svg viewBox="0 0 32 20"><path d="M2 10h22M17 3l8 7-8 7" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
  const wind = el("p", { className: "aim__wind" }, [vane, windText]);
  const result = resultLine("Pick a target, then throw as the needle crosses the gold.");
  const button = el("button", { type: "button", className: "btn primary big", onclick: throwRing });
  let target = 0;
  let stake = STAKES[0];
  let centre = 0.5;
  let position = 0;
  let throwing = false;

  const newWind = () => {
    centre = 0.5 + (secureRandom() - 0.5) * 0.5;
    const side = centre - 0.5;
    windText.textContent = Math.abs(side) < 0.06 ? "Still air" : `${Math.abs(side) > 0.16 ? "Strong" : "Light"} wind from the ${side > 0 ? "left" : "right"}`;
    vane.style.transform = `rotate(${side > 0 ? 0 : 180}deg) scale(${(0.6 + Math.abs(side) * 1.8).toFixed(2)})`;
    vane.style.opacity = Math.abs(side) < 0.06 ? "0.35" : "1";
    bands.style.left = `${(centre - AIM_BAND.near) * 100}%`;
    bands.style.width = `${AIM_BAND.near * 200}%`;
  };

  const label = () => {
    const t = RING_TARGETS[target];
    button.textContent = `Throw for ${fmtChips(stake)}`;
    odds.textContent = `A true aim lands the ${t.label.toLowerCase()} ${Math.round(ringChance(target) * 100)}% of the time and pays ${fmtChips(stake * t.pays)}.`;
    stage.querySelectorAll?.(".ring-target").forEach((node, i) => node.classList.toggle("is-picked", i === target));
  };
  const odds = el("p", { className: "dim pool-note" });
  const targets = choicePills("Target", RING_TARGETS.map((t, i) => ({ value: i, label: t.label, note: `Pays ${t.pays - 1} to 1` })), target, (value) => { target = value; label(); });
  const stakes = choicePills("Bet", STAKES.map((value) => ({ value, label: fmtChips(value) })), stake, (value) => { stake = value; label(); });

  function throwRing() {
    if (throwing) return;
    const off = Math.abs(position - centre);
    const aim = off <= AIM_BAND.true ? "true" : off <= AIM_BAND.near ? "near" : "wide";
    const res = playRingToss(host.session, stake, target, aim);
    if (!res.ok) { sfx("error"); result.show(res); return; }
    host.hooks.onPersist?.();
    throwing = true;
    button.disabled = true;
    sfx("deal");
    result.show({ ok: true, message: `${AIM_WORDS[aim]}. The ring is in the air.` });
    const calm = reducedMotion();
    if (toss.hoop.mode !== "hand") toss.reload(true);
    toss.throwAt(target, { won: res.won, wide: aim === "wide", side: position < centre ? -1 : 1, wind: centre - 0.5 });
    // Asked for less motion: the ring is simply there, or gone.
    if (calm) for (let i = 0; i < 6; i += 1) toss.step(0.5);
    host._later(() => {
      result.show(res);
      cheer(res, stake);
      host._paid();
      host._later(() => { if (!throwing) toss.clear(); }, 900);
      throwing = false;
      button.disabled = false;
      newWind();
    }, calm ? 800 : (FLIGHT + 0.75) * 1000);
  }

  newWind();
  label();
  let sweep = 0;
  const speed = reducedMotion() ? 1.1 : 2.3;
  let painter = null;
  let last = null;
  host._onStop(() => painter?.dispose());
  host._loop((dt) => {
    painter ??= createRingPainter(stage, still);
    const now = performance.now();
    toss.aim = position;
    toss.step(last === null ? 0 : (now - last) / 1000);
    last = now;
    painter.draw(toss);
    if (throwing) return true;
    sweep += dt * speed;
    position = 0.5 + Math.sin(sweep) * 0.5;
    needle.style.left = `${position * 100}%`;
    return true;
  });
  return {
    stage,
    side: [targets, stakes, el("div", { className: "aim-box" }, [wind, meter]), button, odds, result, venueOdds("pool")],
    onKey: (e) => {
      if (e.key !== " " || e.repeat || (document.activeElement?.tagName === "BUTTON" && document.activeElement !== button)) return false;
      throwRing();
      return true;
    },
  };
}

/* Shark Reef */

/** `sway` is how far each wanders up and down, `beat` how often it swims a stroke and `surge` how much of its way it makes on it. */
const SWIMMERS = {
  jellyfish: { y: 380, speed: 34, scale: 0.7, sway: 70, beat: 2.3, surge: 0.8 },
  golden_ray: { y: 165, speed: 138, scale: 0.8, sway: 44, beat: 2.9, surge: 0.3 },
  green_sea_turtle: { y: 500, speed: 62, scale: 0.86, sway: 36, beat: 1.7, surge: 0.6 },
  sand_tiger: { y: 290, speed: 105, scale: 1.02, sway: 18, beat: 4.3, surge: 0.12 },
  sawfish: { y: 645, speed: 84, scale: 0.98, sway: 10, beat: 3.7, surge: 0.18 },
};
const FINDER = { w: 330, h: 230 };

export function reefGame(host) {
  const stage = picture(reefScene(), "The big tank, with five kinds of animal swimming past");
  backdrop(stage, "pool-reef", host);
  const life = shape(stage, "reef-life");
  const tank = stage.querySelector?.("svg") ?? null;
  const result = resultLine("Move the frame over an animal and take the picture. The closer to the middle, the better the score.");
  const docent = speaker("reef_docent", "Robin, reef guide", "The jellyfish is the easy one. Nobody gets the ray first try.");
  const album = el("ul", { className: "reef-album" });
  const button = el("button", { type: "button", className: "btn primary big", textContent: "Take the photo", onclick: shoot });
  const finder = { x: 600, y: 400 };
  const held = new Set();
  let cooling = false;

  if (life) {
    life.innerHTML = `${Object.keys(SHARK_SPECIES).map((id) => `<g data-id="${id}"><g>${fishArt(id)}</g></g>`).join("")}`;
    life.insertAdjacentHTML("afterend", `<g class="reef-finder"><rect x="${-FINDER.w / 2}" y="${-FINDER.h / 2}" width="${FINDER.w}" height="${FINDER.h}" rx="14" fill="#fff" fill-opacity="0.06"/><path d="M${-FINDER.w / 2} ${-FINDER.h / 2 + 46}v-32q0-14 14-14h34M${FINDER.w / 2 - 48} ${-FINDER.h / 2}h34q14 0 14 14v32M${FINDER.w / 2} ${FINDER.h / 2 - 46}v32q0 14-14 14h-34M${-FINDER.w / 2 + 48} ${FINDER.h / 2}h-34q-14 0-14-14v-32" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-16 0h32M0-16v32" stroke="#ffd98a" stroke-width="4" stroke-linecap="round"/></g>`);
  }
  const frame = shape(stage, "reef-finder");
  const spread = Object.keys(SWIMMERS).length;
  const fish = Object.entries(SWIMMERS).map(([id, swim], i) => ({
    id, ...swim, node: life?.querySelector(`[data-id="${id}"]`), dir: i % 2 ? -1 : 1, x: 220 + ((i * 760) / spread + secureRandom() * 160) % 760, phase: i * 1.7, stroke: i * 2.1, tilt: 0,
  }));

  /** Air leaves the rocks in little strings: a few bubbles from one crack, then nothing for a while. */
  const cracks = [118, 402, 860, 1064];
  let crack = 0;
  const breathe = (b, wait) => {
    if (secureRandom() < 0.4) crack = Math.floor(secureRandom() * cracks.length);
    const size = 0.25 + secureRandom() ** 2 * 0.75;
    Object.assign(b, { wait, x: cracks[crack] + (secureRandom() - 0.5) * 34, y: 700 + secureRandom() * 110, up: 0, size, top: 70 + size * 150 + secureRandom() * 30, wide: 3 + secureRandom() * 7, at: secureRandom() * 6 });
    b.node.setAttribute("opacity", "0");
  };
  const bubbles = reducedMotion() ? [] : [...stage.querySelectorAll?.(".reef-bubble") ?? []].map((node) => ({ node }));
  bubbles.forEach((b, i) => breathe(b, i * 0.5 * secureRandom()));

  const drawAlbum = () => {
    const pc = ensurePoolComplex(host.session);
    album.replaceChildren(...Object.values(SHARK_SPECIES).map((species) => {
      const best = pc.sharkPhotos.includes(species.id) ? pc.bestPhotos[species.id] ?? 50 : null;
      return el("li", { className: best === null ? "is-empty" : "" }, [
        el("div", { innerHTML: fishPicture(species.id, best !== null) }), el("strong", { textContent: species.label }), el("span", { textContent: best === null ? "Not yet" : `Best ${best}` }),
      ]);
    }));
  };

  const move = (x, y) => {
    const box = visible();
    finder.x = Math.max(box.left + FINDER.w / 2, Math.min(box.right - FINDER.w / 2, x));
    finder.y = Math.max(FINDER.h / 2, Math.min(800 - FINDER.h / 2, y));
    place(frame, finder.x, finder.y);
  };
  const toTank = (clientX, clientY) => new DOMPoint(clientX, clientY).matrixTransform(tank.getScreenCTM().inverse());
  function visible() {
    const box = stage.getBoundingClientRect?.();
    if (!tank?.getScreenCTM() || !box?.width) return { left: 0, right: 1200 };
    return { left: Math.max(0, toTank(box.left, 0).x), right: Math.min(1200, toTank(box.right, 0).x) };
  }

  function shoot() {
    if (cooling) return;
    cooling = true;
    sfx("deal");
    stage.classList.add("is-flash");
    host._later(() => { cooling = false; stage.classList.remove("is-flash"); }, 380);
    const near = fish.map((f) => ({ f, off: Math.hypot((f.px - finder.x) / 190, (f.py - finder.y) / 125) })).sort((a, b) => a.off - b.off)[0];
    if (!near || near.off > 1) { result.show({ ok: false, message: "A lovely picture of some water." }); return; }
    const res = photographShark(host.session, near.f.id, 100 - near.off * 70);
    host.hooks.onPersist?.();
    result.show(res);
    if (res.fresh) { sfx("unlock"); docent.say(res.unlock ? "That is the whole album. I have been here nine years and I am still missing the sawfish." : "Got it. On to the next one."); }
    drawAlbum();
  }

  const track = (e) => { if (tank && (e.pointerType === "mouse" || e.buttons)) { const p = toTank(e.clientX, e.clientY); move(p.x, p.y); } };
  stage.addEventListener("pointermove", track);
  stage.addEventListener("pointerdown", (e) => { track(e); if (e.pointerType === "mouse") shoot(); });
  drawAlbum();
  const pace = reducedMotion() ? 0.4 : 1;
  const release = (e) => held.delete(e.key);
  window.addEventListener("keyup", release);
  host._onStop(() => window.removeEventListener("keyup", release));
  host._loop((dt, t) => {
    for (const [i, f] of fish.entries()) {
      // A push and a glide: the strokes themselves quicken and slacken, so nothing swims to a count.
      f.stroke += f.beat * pace * dt * (1 + 0.3 * Math.sin(t * 0.37 * pace + f.phase * 2));
      const push = Math.sin(f.stroke) + 0.35 * Math.sin(f.stroke * 2 + 0.6);
      f.x += f.dir * f.speed * pace * dt * (1 + f.surge * push);
      if (f.x > 1420) f.dir = -1;
      if (f.x < -220) f.dir = 1;
      f.px = f.x;
      const bell = f.id === "jellyfish";
      const slow = (0.62 + i * 0.083) * pace;
      const before = f.py;
      f.py = f.y + (Math.sin(t * slow + f.phase) * 0.72 + Math.sin(t * slow * 0.57 + f.phase * 1.9) * 0.28) * f.sway - (bell ? push * 9 : 0);
      // Nose up when it climbs; the body gives a little with each stroke.
      const climb = dt > 0 && before !== undefined ? (f.py - before) / dt : 0;
      f.tilt += (Math.max(-16, Math.min(16, (climb / f.speed) * 34)) - f.tilt) * Math.min(1, dt * 3);
      const give = push * (bell ? 0.07 : 0.022) * pace;
      const turn = bell ? Math.sin(t * 0.43 + 1) * 7 : f.dir * f.tilt + Math.sin(f.stroke - 0.8) * f.dir * 1.1;
      f.node?.setAttribute("transform", `translate(${f.px.toFixed(1)} ${f.py.toFixed(1)}) rotate(${turn.toFixed(2)}) scale(${((bell ? 1 : f.dir) * f.scale * (1 - give)).toFixed(3)} ${(f.scale * (1 + give)).toFixed(3)})`);
    }
    for (const b of bubbles) {
      b.wait -= dt;
      if (b.wait > 0) continue;
      // Little ones crawl and shiver, big ones hurry and swell on the way up.
      b.up = Math.min(b.top, b.up + b.top * 1.8 * dt);
      b.y -= b.up * dt; b.at += b.up * dt * 0.06;
      const size = b.size * (1 + (820 - b.y) / 2600);
      place(b.node, b.x + Math.sin(b.at) * b.wide + Math.sin(b.at * 0.41 + b.wide) * 6, b.y, `${(size * (1 + 0.07 * Math.sin(b.at * 2.3))).toFixed(3)} ${(size * (1 - 0.07 * Math.sin(b.at * 2.3))).toFixed(3)}`);
      b.node.setAttribute("opacity", Math.min(0.75, (820 - b.y) / 90).toFixed(2));
      if (b.y < -30) breathe(b, 0.2 + secureRandom() * 5);
    }
    if (held.size) {
      const step = 460 * dt;
      move(finder.x + (held.has("ArrowRight") - held.has("ArrowLeft")) * step, finder.y + (held.has("ArrowDown") - held.has("ArrowUp")) * step);
    } else if (t < 0.1) move(finder.x, finder.y);
    return true;
  });
  return {
    stage,
    side: [docent, button, result, album],
    onKey: (e) => {
      if (e.key.startsWith("Arrow")) { held.add(e.key); return true; }
      if (e.key !== " " || e.repeat || document.activeElement === button) return false;
      shoot();
      return true;
    },
  };
}

/* Beach rave */

const PAD_LOOK = [
  { tone: "#f7669a", sound: "tick", art: "M20 44V24q0-6 6-6h14q6 0 6 6v10q0 14-13 16v8H24v-8q-4-2-4-6Z" },
  { tone: "#34c3bf", sound: "chip", art: "M12 40h18l6-10 8 6-8 14H12ZM36 18h18l6-6 6 6-8 12H36Z" },
  { tone: "#ffd34f", sound: "step", art: "M34 10a24 24 0 1 1-22 15l8 3a16 16 0 1 0 14-10v9L20 14 34 1Z" },
  { tone: "#9a7bff", sound: "flip", art: "M14 12l10 16v26h16V28l10-16-7-4-11 17L21 8Z" },
];

export function raveGame(host) {
  const stage = picture(raveScene(), "The rave: a lit stage by the water and a dance floor full of glow sticks");
  backdrop(stage, "pool-beach_rave", host);
  const call = el("p", { className: "stage-call", role: "status" });
  const dj = speaker("rave_dj", "Neon Nora, DJ", "I play it, you dance it. Three rounds, and the crowd pays for all three.");
  const result = resultLine("The pads light up in order. Press them back in the same order.");
  const pips = el("ol", { className: "rave-pips", "aria-hidden": "true" });
  const button = el("button", { type: "button", className: "btn primary big", onclick: start });
  let listening = false;

  const pads = PAD_LOOK.map((look, i) => el("button", {
    type: "button", className: "rave-pad", style: `--tone:${look.tone}`, disabled: true, onclick: () => press(i),
    innerHTML: `<svg viewBox="0 0 66 62" aria-hidden="true"><path d="${look.art}"/></svg><span>${RAVE_MOVES[i]}</span><kbd>${i + 1}</kbd>`,
  }));

  const label = () => {
    const owed = ensurePoolComplex(host.session).raveMoves.length > 0;
    button.textContent = button.disabled ? "The crowd is watching" : owed ? "Pick up your dance" : `Dance, ${fmtChips(POOL_PRICES.rave)}`;
    const round = owed ? ensurePoolComplex(host.session).raveRound : -1;
    pips.replaceChildren(...RAVE_ROUNDS.map((moves, i) => el("li", { className: i < round ? "is-done" : i === round ? "is-now" : "", textContent: `${moves} moves` })));
  };

  const light = (i, ms = 360) => {
    pads[i].classList.add("is-lit");
    stage.style.setProperty?.("--beam", PAD_LOOK[i].tone);
    stage.classList.add("is-beat");
    sfx(PAD_LOOK[i].sound);
    host._later(() => { pads[i].classList.remove("is-lit"); stage.classList.remove("is-beat"); }, ms);
  };

  function start() {
    const res = startRaveDance(host.session);
    host._paid();
    if (!res.ok) { sfx("error"); result.show(res); return; }
    button.disabled = true;
    ensurePoolComplex(host.session).raveStep = 0;
    result.show(null);
    playRound();
  }

  function playRound() {
    listening = false;
    for (const pad of pads) pad.disabled = true;
    label();
    call.textContent = "Watch";
    const moves = raveSequence(host.session);
    const beat = 620 - ensurePoolComplex(host.session).raveRound * 70;
    /* Each move waits for the last one, so a slow machine never runs two flashes of one pad together. */
    const show = (i) => {
      if (i < moves.length) { light(moves[i], beat * 0.66); host._later(() => show(i + 1), beat); return; }
      listening = true;
      for (const pad of pads) pad.disabled = false;
      call.textContent = `Your turn, ${moves.length} moves`;
      if (document.activeElement === document.body) pads[0].focus({ preventScroll: true });
    };
    host._later(() => show(0), 700);
  }

  function press(i) {
    if (!listening) return;
    light(i, 220);
    const res = submitRaveMove(host.session, i);
    host.hooks.onPersist?.();
    const pc = ensurePoolComplex(host.session);
    if (res.over) {
      listening = false;
      for (const pad of pads) pad.disabled = true;
      button.disabled = false;
      call.textContent = res.payout > POOL_PRICES.rave ? "What a dance" : "Thank you, good night";
      result.show(res);
      cheer(res, POOL_PRICES.rave);
      dj.say(pc.flags.rave_danced && res.payout >= 25 ? "Somebody get this one a glow stick." : "Happens to everyone. It happened to me at my own wedding.");
      host._paid();
      label();
      button.focus({ preventScroll: true });
    } else if (res.roundDone) {
      call.textContent = res.message;
      sfx("win");
      listening = false;
      host._later(playRound, 900);
    } else call.textContent = `Move ${pc.raveStep + 1} of ${RAVE_ROUNDS[pc.raveRound]}`;
  }

  label();
  stage.append?.(call);
  return {
    stage: [stage, el("div", { className: "rave-pads" }, pads)],
    side: [dj, pips, button, result, venueOdds("pool")],
    onKey: (e) => {
      const i = "1234".indexOf(e.key);
      if (i < 0 || e.repeat) return false;
      press(i);
      return true;
    },
  };
}
