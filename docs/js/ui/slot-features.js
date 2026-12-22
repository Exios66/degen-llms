/**
 * The bonus rounds, played over the reels: the wheel, the pick, free games and
 * hold and spin. Each one tells a story that `rollFeature` has already written.
 */
import { fmtChips } from "../core.js";
import { pace, reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { cabinetOf, machineSymbolSrc } from "./slot-cabinets.js";
import { symbolImg } from "./slot-symbols.js";
import { countTo } from "./table-kit.js";
import { el } from "./shell.js";

const HOW = {
  wheel: () => "One turn of the wheel. Whatever stops at the pointer is yours.",
  pick: ({ rounds }) => (rounds.length > 1 ? `${["", "One", "Two", "Three"][rounds.length]} rounds. Choose one each time and keep every prize.` : `Lift ${["", "one", "two", "three"][rounds[0].picks]} of the ${["", "", "", "three", "four", "five", "six", "seven", "eight", "nine"][rounds[0].prizes.length]} lids and keep what is inside.`),
  freeGames: ({ games, multiplier, atLeast }) => `${games} free games, every win paid ${multiplier} times over. Never less than ${atLeast}x your bet.`,
  holdSpin: ({ respins, full }) => `Coins stay where they land and reset the count to ${respins}. Fill the board for ${full}x more.`,
};
export const featureRules = (machine) => HOW[machine.feature.kind](machine.feature);

const PICK = {
  spooky_link: { closed: "cauldron", ask: "Lift a lid", per: 3 },
  joust_reels: { closed: "shield", ask: "Choose a shield to strike", per: 3, rounds: ["First pass", "Second pass", "Third pass"] },
};

/** Waits that end early when the player skips or leaves. */
function stopwatch() {
  let hurry = false;
  let wake = null;
  const release = () => { const w = wake; wake = null; w?.(); };
  return {
    closed: false,
    wait(ms) {
      if (hurry || this.closed) return Promise.resolve();
      return new Promise((resolve) => {
        const timer = setTimeout(release, pace(ms));
        wake = () => { clearTimeout(timer); resolve(); };
      });
    },
    skip() { hurry = true; release(); },
    close() { this.closed = true; this.skip(); },
    get hurry() { return hurry; },
  };
}

/* ── Wheel ──────────────────────────────────────────────────────────────── */

const WHEEL_COLORS = ["#c81f3c", "#f2b134", "#1c6fc4", "#1f9a58", "#7b36c9", "#e8701e"];

function wheelSvg(segments, glow) {
  const n = segments.length;
  const top = Math.max(...segments);
  const step = (Math.PI * 2) / n;
  const at = (r, a) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
  const slices = segments.map((prize, i) => {
    const a = i * step;
    const gold = prize === top;
    return `<path d="M0 0L${at(92, a - step / 2)}A92 92 0 0 1 ${at(92, a + step / 2)}Z" fill="${gold ? "#fff4cf" : WHEEL_COLORS[i % WHEEL_COLORS.length]}" stroke="#2a1405" stroke-width="1"/>
      <text transform="rotate(${(a * 180) / Math.PI}) translate(0 -75)" text-anchor="middle" dominant-baseline="central" font-size="${gold ? 14 : 12.5}" font-weight="800" fill="${gold ? "#b10d2c" : "#fff"}" stroke="${gold ? "none" : "rgba(0,0,0,.45)"}" stroke-width="2.4" paint-order="stroke">${prize}</text>`;
  }).join("");
  const pegs = segments.map((_, i) => { const [x, y] = at(92, (i + 0.5) * step).split(" "); return `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff6d8" stroke="#7a4b0c" stroke-width=".8"/>`; }).join("");
  return `<svg viewBox="-104 -104 208 208" aria-hidden="true"><defs>
      <linearGradient id="wheel-rim" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#d79a2b"/><stop offset=".8" stop-color="#7d4a0c"/><stop offset="1" stop-color="#ffe19a"/></linearGradient>
      <radialGradient id="wheel-shade"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>
    <circle r="101" fill="url(#wheel-rim)"/><g class="bonuswheel__turn">${slices}${pegs}</g><circle r="92" fill="url(#wheel-shade)" pointer-events="none"/>
    <circle r="20" fill="url(#wheel-rim)" stroke="#5a3207" stroke-width="1.5"/><circle r="11" fill="${glow}"/>
    <path d="M-10-104H10L0-82Z" fill="#e0242e" stroke="#fff" stroke-width="2"/></svg>`;
}

async function playWheel({ stage, machine, feature, clock }) {
  const { segments } = machine.feature;
  const node = el("div", { className: "bonuswheel", innerHTML: wheelSvg(segments, cabinetOf(machine).glow) });
  stage.replaceChildren(node);
  const turn = node.querySelector(".bonuswheel__turn");
  const slice = 360 / segments.length;
  const land = 360 * 6 - feature.stop * slice + slice * 0.22;
  await clock.wait(250);
  if (!clock.hurry && !reducedMotion()) {
    const spin = turn.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${land}deg)` }], { duration: pace(5200), easing: "cubic-bezier(.12,.62,.12,1)", fill: "forwards" });
    let seen = 0;
    const ticks = setInterval(() => {
      const passed = Math.floor((spin.effect.getComputedTiming().progress ?? 1) * (land / slice));
      if (passed !== seen) { seen = passed; sfx("tick"); }
    }, 50);
    await Promise.race([spin.finished, clock.wait(5200)]);
    clearInterval(ticks);
    spin.cancel();
  }
  turn.setAttribute("transform", `rotate(${land % 360})`);
  node.classList.add("is-landed");
  sfx("gate");
  await clock.wait(900);
}

/* ── Pick ───────────────────────────────────────────────────────────────── */

async function playPick({ stage, machine, feature, clock, say, total, auto }) {
  const look = PICK[machine.id];
  let won = 0;
  for (const [index, round] of feature.rounds.entries()) {
    if (clock.closed) return;
    let opened = 0;
    let done;
    const finished = new Promise((resolve) => { done = resolve; });
    const ask = () => say(`${look.rounds ? `${look.rounds[index]}. ` : ""}${look.ask}${round.picks > 1 ? `: ${round.picks - opened} left` : ""}`);
    const reveal = (box, prize, mine) => {
      box.disabled = true;
      box.classList.add(mine ? "is-mine" : "is-missed");
      box.replaceChildren(symbolImg("coin"), el("b", { textContent: `${prize}x` }));
      box.setAttribute("aria-label", mine ? `You found ${prize} times your bet` : `Missed ${prize} times your bet`);
    };
    const boxes = round.prizes.map((_, i) => el("button", {
      type: "button", className: "pickbox", "aria-label": `${look.ask}, number ${i + 1}`,
      onclick: (e) => {
        if (opened >= round.picks) return;
        const prize = round.prizes[opened];
        opened += 1;
        won += prize;
        reveal(e.currentTarget, prize, true);
        sfx("register");
        total(won);
        if (opened < round.picks) { ask(); return; }
        boxes.filter((b) => !b.disabled).forEach((b, k) => reveal(b, round.prizes[round.picks + k], false));
        done();
      },
    }, [symbolImg(look.closed)]));
    const grid = el("div", { className: "pickgrid", style: `--per:${look.per}` }, boxes);
    stage.replaceChildren(grid);
    ask();
    clock.advance = () => boxes.find((b) => !b.disabled)?.click();
    boxes[0].focus({ preventScroll: true });
    if (auto || clock.closed) {
      for (const box of boxes.slice(0, round.picks)) { await clock.wait(420); box.click(); }
    }
    await Promise.race([finished, clock.left]);
    clock.advance = null;
    await clock.wait(1400);
  }
}

/* ── Free games ─────────────────────────────────────────────────────────── */

async function playFreeGames({ stage, machine, feature, clock, say, total, reels }) {
  const { multiplier } = machine.feature;
  stage.classList.add("bonus__stage--clear");
  stage.replaceChildren();
  let won = 0;
  for (const [i, game] of feature.spins.entries()) {
    if (clock.closed) return;
    say(`Free game ${i + 1} of ${feature.spins.length}, every win times ${multiplier}`);
    if (!clock.hurry) {
      const spin = reels.spin(game.reels.map((r) => r.name), { speed: 0.55 });
      clock.advance = () => { clock.skip(); reels.slam(); };
      await Promise.race([spin, clock.left]);
      clock.advance = null;
    }
    won += game.pays;
    if (game.pays && !clock.hurry) {
      const line = game.reels.map((r) => r.name);
      reels.highlight(line[0] === line[1] ? (line[1] === line[2] ? 3 : 2) : 1);
      sfx(game.pays >= 40 ? "win" : "register");
      total(won);
      say(`Free game ${i + 1} pays ${game.pays}x`);
      await clock.wait(950);
    } else await clock.wait(160);
  }
  if (clock.closed) return;
  reels.show(feature.spins.at(-1).reels.map((r) => r.name));
  if (feature.multiple > won) say(`Topped up to the ${feature.multiple}x minimum`);
  total(feature.multiple);
  await clock.wait(900);
}

/* ── Hold and spin ──────────────────────────────────────────────────────── */

async function playHoldSpin({ stage, machine, feature, clock, say, total }) {
  const { cells, respins, full } = machine.feature;
  const coinArt = machine.feature.key.split("|")[0];
  const slots = Array.from({ length: cells }, () => el("div", { className: "holdcell" }));
  const lamps = Array.from({ length: respins }, () => el("i"));
  stage.replaceChildren(
    el("div", { className: "holdleft", "aria-hidden": "true" }, [el("span", { textContent: "Spins left" }), ...lamps]),
    el("div", { className: "holdgrid" }, slots),
  );
  let won = 0;
  let left = respins;
  const setLeft = (n) => { left = n; lamps.forEach((lamp, i) => lamp.classList.toggle("is-on", i < n)); };
  const drop = async (coins) => {
    for (const { cell, pays } of coins) {
      slots[cell].classList.add("is-held");
      slots[cell].replaceChildren(symbolImg("freecoin"), el("b", { textContent: `${pays}x` }));
      won += pays;
      total(won);
      sfx("register");
      await clock.wait(260);
    }
  };
  setLeft(respins);
  clock.advance = () => clock.skip();
  await drop(feature.steps[0]);
  for (const landed of feature.steps.slice(1)) {
    if (clock.closed) return;
    setLeft(left - 1);
    say(left ? `${left + 1} spins left` : "Last spin");
    stage.classList.add("is-rolling");
    if (!clock.hurry) sfx("reelStart");
    await clock.wait(820);
    stage.classList.remove("is-rolling");
    if (landed.length) { await drop(landed); setLeft(respins); } else await clock.wait(200);
  }
  if (feature.filled) { say(`The board is full: ${full}x more`); total(feature.multiple); sfx("bigWin"); }
  clock.advance = null;
  await clock.wait(900);
}

const PLAYS = { wheel: playWheel, pick: playPick, freeGames: playFreeGames, holdSpin: playHoldSpin };

/**
 * Put the feature on over the glass. Resolves when the player has seen the
 * total. `advance()` presses on: starts it, opens the next box or skips ahead.
 */
export function openFeature({ host, machine, feature, bet, reels, auto = false }) {
  const { glow } = cabinetOf(machine);
  const clock = stopwatch();
  let leave;
  clock.left = new Promise((resolve) => { leave = resolve; });
  const line = el("p", { className: "bonus__say", role: "status", textContent: featureRules(machine) });
  const sum = el("b", { className: "bonus__total", textContent: fmtChips(0) });
  const stage = el("div", { className: "bonus__stage" });
  const art = el("img", { src: machineSymbolSrc(machine, machine.feature.key.split("|")[0]), alt: "", className: "bonus__art" });
  const start = el("button", { type: "button", className: "btn big bonus__start", textContent: "Start" });
  const node = el("div", { className: `bonus bonus--${feature.kind}`, style: `--cab-glow:${glow}` }, [
    el("div", { className: "bonus__head" }, [el("h2", { textContent: feature.name }), sum]),
    stage, line,
  ]);
  stage.append(art, start);
  host.appendChild(node);
  sfx("unlock");

  let shown = 0;
  const total = (multiple) => { countTo(sum, shown, multiple * bet, { ms: 420 }); shown = multiple * bet; };
  const started = new Promise((resolve) => { start.onclick = resolve; clock.advance = resolve; });
  start.focus({ preventScroll: true });

  const done = (async () => {
    await Promise.race([started, clock.left, ...(auto ? [clock.wait(1300)] : [])]);
    clock.advance = null;
    if (!clock.closed) await PLAYS[feature.kind]({ stage, machine, feature, clock, say: (text) => { line.textContent = text; }, total, reels, auto });
    if (clock.closed) return;
    total(feature.multiple);
    node.classList.add("is-done");
    line.textContent = `${feature.name} pays ${feature.multiple.toLocaleString("en-US")}x your bet: ${fmtChips(feature.multiple * bet)}`;
    await new Promise((resolve) => { clock.advance = resolve; clock.left.then(resolve); setTimeout(resolve, pace(auto ? 1100 : 1900)); });
    node.remove();
  })();

  return {
    done,
    advance: () => (clock.advance ? clock.advance() : clock.skip()),
    close() { clock.close(); leave(); node.remove(); },
  };
}
