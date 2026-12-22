/** A scratch ticket: printed front, prize table on the back, and foil you rub off. */
import { fmtChips } from "../core.js";
import { hash2, seeded } from "../gfx/hash.js";
import { PRINT_RUN, SCRATCH_PRIZES, TICKET_TYPES, scratchReturn } from "../lottery.js";
import { reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { FOILS, ticketArt } from "./lottery-art.js";
import { cardFaceUrl, cardName } from "./playing-cards.js";
import { el } from "./shell.js";

const GRID = 56;
const OPEN_AT = 0.5;
const RANKS = { 11: "J", 12: "Q", 13: "K", 14: "A" };

/** Prize money short enough for the space under a number. */
export function prizeText(amount) {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 2 })}M`;
  return amount >= 100_000 ? `$${(amount / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}K` : fmtChips(amount);
}

const cell = (name, className, children, wins = false) => {
  const node = el("div", { className: `scratch__cell ${className}`.trim() }, children);
  return { node, name, wins };
};

/** The printed spots of each game, in the order "Scratch the next spot" takes them. */
const PRINTS = {
  match3({ cells }, price, win) {
    return cells.map((m) => cell(fmtChips(m * price), "", [el("strong", { textContent: prizeText(m * price) })], win > 0 && m * price === win));
  },
  beat({ hands }, price) {
    return hands.map(({ house, yours, amount }, i) => {
      const side = (label, { rank, suit }) => {
        const card = { rank: RANKS[rank] ?? String(rank), suit };
        return { name: cardName(card), node: el("span", { className: "scratch__card" }, [el("img", { src: cardFaceUrl(card), alt: "" }), label]) };
      };
      const [theirs, mine] = [side("House", house), side("You", yours)];
      const wins = yours.rank > house.rank;
      return cell(`Hand ${i + 1}: house ${theirs.name}, you ${mine.name}, for ${fmtChips(amount * price)}`, "scratch__cell--hand", [theirs.node, mine.node, el("strong", { textContent: prizeText(amount * price) })], wins);
    });
  },
  numbers({ winning, yours, bonus }, price) {
    return [
      ...winning.map((n) => cell(`Winning number ${n}`, "scratch__cell--winning", [el("strong", { textContent: String(n) })], yours.some((spot) => spot.n === n))),
      ...(bonus ? [cell(`Bonus, times ${bonus}`, "scratch__cell--bonus", [el("strong", { textContent: `x${bonus}` }), "Bonus"], bonus > 1 && yours.some((spot) => winning.includes(spot.n)))] : []),
      ...yours.map(({ n, amount }) => cell(`Your number ${n}, for ${fmtChips(amount * price)}`, "", [el("strong", { textContent: String(n) }), prizeText(amount * price)], winning.includes(n))),
    ];
  },
};
PRINTS.bonus = PRINTS.numbers;

function backOf(ticketId, price) {
  const { name } = TICKET_TYPES[ticketId];
  const rows = SCRATCH_PRIZES[ticketId];
  const winners = rows.reduce((sum, [count]) => sum + count, 0);
  return el("div", { className: "scratch__face scratch__back" }, [
    el("h3", { textContent: `${name} prizes` }),
    el("table", {}, [
      el("thead", {}, [el("tr", {}, ["Prize", "In a million", "Odds, 1 in"].map((t) => el("th", { scope: "col", textContent: t })))]),
      el("tbody", {}, rows.map(([count, multiple]) => el("tr", {}, [
        el("td", { textContent: fmtChips(multiple * price) }), el("td", { textContent: count.toLocaleString("en-US") }),
        el("td", { textContent: (PRINT_RUN / count).toLocaleString("en-US", { maximumFractionDigits: count > 99_999 ? 1 : 0 }) }),
      ]))),
    ]),
    el("p", { textContent: `One ticket in ${(PRINT_RUN / winners).toFixed(1)} wins something. The prizes add up to ${Math.round(scratchReturn(ticketId) * 100)}% of the price of every ticket printed.` }),
  ]);
}

/**
 * @param {string} ticketId
 * @param {number} price what the ticket costs, which its prizes are printed from
 * @param {{ onOpen: (name: string) => void, onDone: () => void }} hooks
 */
export function scratchTicket(ticketId, price, { onOpen, onDone }) {
  const { name, description, game } = TICKET_TYPES[ticketId];
  const [base, sheen, ink] = FOILS[ticketId];
  const print = el("div", { className: "scratch__print" });
  const canvas = el("canvas", { className: "scratch__foil", "aria-hidden": "true" });
  const play = el("div", { className: "scratch__play" }, [print, canvas]);
  const node = el("div", { className: "scratch", "data-game": game, "data-ticket": ticketId }, [
    el("div", { className: "scratch__turn" }, [
      el("div", { className: "scratch__face scratch__front" }, [
        el("div", { className: "scratch__art", innerHTML: ticketArt(ticketId) }),
        el("div", { className: "scratch__title" }, [el("h3", { textContent: name }), el("span", { textContent: fmtChips(price) })]),
        el("p", { className: "scratch__rule", textContent: description }),
        play,
      ]),
      backOf(ticketId, price),
    ]),
  ]);

  let cells = [];
  let cleared = new Uint8Array(GRID * GRID);
  let strokes = [];
  let live = false;
  let last = null;
  let lastSound = 0;

  function paintFoil() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const g = canvas.getContext("2d");
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const metal = g.createLinearGradient(0, 0, w, h);
    for (let i = 0; i <= 6; i += 1) metal.addColorStop(i / 6, i % 2 ? sheen : base);
    g.fillStyle = metal;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    for (let i = 0; i < (w * h) / 26; i += 1) {
      g.globalAlpha = 0.05 + hash2(i, 1) * 0.1;
      g.fillRect(hash2(i, 2) * w, hash2(i, 3) * h, 1.4, 1.4);
    }
    g.globalAlpha = 0.5;
    g.strokeStyle = ink;
    g.lineWidth = 1.2;
    const step = 34;
    for (let row = 0; row * step < h + step; row += 1) {
      for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) foilMark(g, x, row * step + 6);
    }
    g.globalAlpha = 1;
    for (const { node: spot } of cells.length ? cells : []) {
      const r = rectOf(spot);
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.beginPath();
      g.roundRect(r.x * w + 2, r.y * h + 2, r.w * w - 4, r.h * h - 4, 9);
      g.stroke();
    }
    g.globalCompositeOperation = "destination-out";
    for (const stroke of strokes) rub(g, stroke);
  }

  function foilMark(g, x, y) {
    g.beginPath();
    if (game === "match3") { g.moveTo(x - 6, y + 3); g.lineTo(x - 3, y - 4); g.lineTo(x + 4, y - 5); g.lineTo(x + 7, y + 2); g.lineTo(x + 1, y + 6); } else if (game === "beat") g.roundRect(x - 4.5, y - 6, 9, 12, 2);
    else if (game === "numbers") { g.moveTo(x - 5, y + 6); g.lineTo(x - 5, y - 2); g.lineTo(x, y - 6); g.lineTo(x + 5, y - 2); g.lineTo(x + 5, y + 6); } else { g.moveTo(x, y + 6); g.lineTo(x - 6, y - 2); g.lineTo(x - 3, y - 6); g.lineTo(x + 3, y - 6); g.lineTo(x + 6, y - 2); }
    g.closePath();
    g.stroke();
  }

  const rectOf = (spot) => ({ x: spot.offsetLeft / print.clientWidth, y: spot.offsetTop / print.clientHeight, w: spot.offsetWidth / print.clientWidth, h: spot.offsetHeight / print.clientHeight });

  /** A stroke is a line rubbed with a fingertip, or a whole spot cleared at once. */
  function rub(g, { from, to, spot, size }) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (spot) { const r = rectOf(spot); g.fillRect(r.x * w - 1, r.y * h - 1, r.w * w + 2, r.h * h + 2); return; }
    g.lineCap = "round";
    g.lineWidth = size;
    g.beginPath();
    g.moveTo(from[0] * w, from[1] * h);
    g.lineTo(to[0] * w + 0.01, to[1] * h);
    g.stroke();
    // Ragged edges, so it looks rubbed and not cut.
    const rough = seeded(Math.floor((to[0] * 997 + to[1] * 613) * 100));
    for (let i = 0; i < 9; i += 1) {
      const angle = rough() * 6.3;
      const reach = size * (0.42 + rough() * 0.2);
      g.beginPath();
      g.arc(to[0] * w + Math.cos(angle) * reach, to[1] * h + Math.sin(angle) * reach, 1 + rough() * 3.4, 0, 7);
      g.fill();
    }
  }

  function apply(stroke) {
    strokes.push(stroke);
    const g = canvas.getContext("2d");
    g.globalCompositeOperation = "destination-out";
    rub(g, stroke);
  }

  function markCleared(from, to, size) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const reach = size / 2;
    const steps = Math.max(1, Math.ceil(Math.hypot((to[0] - from[0]) * w, (to[1] - from[1]) * h) / (reach / 2)));
    for (let s = 0; s <= steps; s += 1) {
      const cx = (from[0] + ((to[0] - from[0]) * s) / steps) * w;
      const cy = (from[1] + ((to[1] - from[1]) * s) / steps) * h;
      for (let gy = Math.max(0, Math.floor(((cy - reach) / h) * GRID)); gy < Math.min(GRID, ((cy + reach) / h) * GRID); gy += 1) {
        for (let gx = Math.max(0, Math.floor(((cx - reach) / w) * GRID)); gx < Math.min(GRID, ((cx + reach) / w) * GRID); gx += 1) {
          if (Math.hypot(((gx + 0.5) / GRID) * w - cx, ((gy + 0.5) / GRID) * h - cy) <= reach) cleared[gy * GRID + gx] = 1;
        }
      }
    }
    for (const spot of cells) if (!spot.open && clearedShare(spot.node) >= OPEN_AT) open(spot);
  }

  function clearedShare(spot) {
    const r = rectOf(spot);
    let on = 0;
    let all = 0;
    for (let gy = Math.ceil(r.y * GRID); gy < (r.y + r.h) * GRID; gy += 1) {
      for (let gx = Math.ceil(r.x * GRID); gx < (r.x + r.w) * GRID; gx += 1) { all += 1; on += cleared[gy * GRID + gx]; }
    }
    return on / all;
  }

  function open(spot, quiet = false) {
    spot.open = true;
    spot.node.classList.add("is-open");
    spot.node.removeAttribute("aria-hidden");
    apply({ spot: spot.node });
    if (!quiet) { sfx("tick"); onOpen(spot.name); }
    if (cells.every((c) => c.open)) finish();
  }

  function finish() {
    if (!live) return;
    live = false;
    play.classList.add("is-done");
    for (const c of cells) c.node.classList.toggle("is-win", c.wins);
    onDone();
  }

  function flecks(x, y) {
    if (reducedMotion() || play.childElementCount > 26) return;
    const bit = el("i", { className: "scratch__fleck", style: `left:${x}px;top:${y}px;background:${sheen}` });
    play.appendChild(bit);
    const drift = (hash2(Math.floor(x), Math.floor(y)) - 0.5) * 60;
    bit.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${drift}px, 70px) rotate(${drift * 9}deg)`, opacity: 0 }], { duration: 620, easing: "cubic-bezier(.3,0,.8,.6)" }).finished.then(() => bit.remove(), () => bit.remove());
  }

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const drag = (e) => {
    if (!live || !last) return;
    const size = e.pointerType === "mouse" ? 36 : 44;
    for (const move of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const to = at(move);
      apply({ from: last, to, size });
      markCleared(last, to, size);
      last = to;
      if (!live) return;
    }
    if (e.timeStamp - lastSound > 70) {
      lastSound = e.timeStamp;
      sfx("scratch");
      flecks(last[0] * canvas.clientWidth, last[1] * canvas.clientHeight);
    }
  };
  canvas.addEventListener("pointerdown", (e) => { if (!live) return; canvas.setPointerCapture(e.pointerId); last = at(e); drag(e); });
  canvas.addEventListener("pointermove", drag);
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { last = null; });
  const resize = new ResizeObserver(paintFoil);
  resize.observe(canvas);

  return {
    node,
    /** Print a bought ticket and lay the foil over it. */
    load({ layout, win }) {
      cells = PRINTS[game](layout, price, win);
      for (const c of cells) c.node.setAttribute("aria-hidden", "true");
      print.replaceChildren(...cells.map((c) => c.node));
      cleared = new Uint8Array(GRID * GRID);
      strokes = [];
      live = true;
      play.classList.remove("is-done");
      play.classList.add("is-live");
      paintFoil();
    },
    get live() { return live; },
    scratchNext() { const next = cells.find((c) => !c.open); if (live && next) { sfx("scratch"); open(next); } },
    revealAll() { if (!live) return; sfx("scratch"); for (const c of cells) if (!c.open) open(c, true); },
    turn(over = !node.classList.contains("is-turned")) { node.classList.toggle("is-turned", over); return over; },
    dispose() { resize.disconnect(); },
  };
}
