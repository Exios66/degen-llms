/** The Trading Floor's pictures: the price chart and the profit-at-expiry diagram. */
import { TICKS_PER_BAR, formatSpot, groupBars } from "../marketSymbols.js";
import { expiryValue } from "../tradingDesk.js";
import { fmtChips } from "../core.js";
import { el } from "./shell.js";

const UP = "#6fe39a";
const DOWN = "#ff8a7d";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** How much history each view shows: bars per candle and how many candles. */
export const RANGES = {
  day: { label: "2 days", size: 1, candles: 52 },
  week: { label: "Week", size: 3, candles: 44 },
  month: { label: "Month", size: 13, candles: 42 },
};

function niceStep(span, target) {
  const raw = span / target;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find((m) => m * power >= raw) * power;
}

/**
 * Candles or a line on a canvas. Call draw() after the market moves.
 * `options.lines()` gives price levels to mark: [{ price, label, tone }].
 */
export function priceChart(market, { symbol, range, style, lines }) {
  const canvas = el("canvas", { className: "trading-chart__canvas", role: "img" });
  const readout = el("p", { className: "trading-chart__readout", "aria-hidden": "true" });
  const node = el("div", { className: "trading-chart" }, [canvas, readout]);
  let hover = null;
  let shown = null;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    const g = canvas.getContext("2d");
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, width, height);

    const name = symbol();
    const { size, candles } = RANGES[range()];
    const all = market.bars(name);
    const grouped = groupBars(all, size);
    const bars = grouped.slice(-candles);
    const firstBar = (grouped.length - bars.length) * size;
    const liveFrom = all.length - market.quote(name).bars.length;
    const { spot, open } = market.quote(name);

    const levels = lines();
    const low = Math.min(...bars.map((b) => b.l));
    const high = Math.max(...bars.map((b) => b.h));
    // A level far off the chart would flatten the candles, so only near ones stretch it.
    const near = levels.map((l) => l.price).filter((p) => p > low - (high - low) * 0.6 && p < high + (high - low) * 0.6);
    const pad = (Math.max(high, ...near) - Math.min(low, ...near)) * 0.08 || spot * 0.01;
    const bottom = Math.min(low, ...near) - pad;
    const top = Math.max(high, ...near) + pad;

    const axisW = Math.max(54, g.measureText(formatSpot(top)).width + 34);
    const plotW = width - axisW;
    const plotH = height - 24;
    const y = (p) => ((top - p) / (top - bottom)) * plotH;
    const slot = plotW / candles;
    const x = (i) => (i + 0.5) * slot;

    g.font = "500 11.5px 'Figtree Variable', Figtree, sans-serif";
    g.textBaseline = "middle";
    const step = niceStep(top - bottom, Math.max(3, plotH / 62));
    for (let p = Math.ceil(bottom / step) * step; p < top; p += step) {
      g.fillStyle = "rgba(255,233,196,0.07)";
      g.fillRect(0, Math.round(y(p)), plotW, 1);
      if (Math.abs(y(p) - y(spot)) < 17) continue;
      g.fillStyle = "#ac9a8c";
      g.fillText(formatSpot(p), plotW + 8, y(p));
    }

    // A faint rule and a weekday wherever a new day opens.
    const perDay = market.rules.ticksPerDay;
    const dayOf = (i) => Math.floor((market.startTick + (firstBar + i * size - liveFrom) * TICKS_PER_BAR) / perDay);
    let lastLabel = -80;
    for (let i = 1; i < bars.length; i += 1) {
      const day = dayOf(i);
      if (day === dayOf(i - 1)) continue;
      const at = Math.round(i * slot);
      const weekday = ((day % 5) + 5) % 5;
      if (range() === "month" && weekday !== 0) continue;
      g.fillStyle = "rgba(255,233,196,0.09)";
      g.fillRect(at, 0, 1, plotH);
      if (at - lastLabel > 46 && at < plotW - 30) {
        g.fillStyle = "#ac9a8c";
        g.fillText(WEEKDAYS[weekday], at + 5, plotH + 13);
        lastLabel = at;
      }
    }

    if (style() === "line") {
      const rising = spot >= open;
      g.beginPath();
      bars.forEach((b, i) => (i ? g.lineTo(x(i), y(b.c)) : g.moveTo(x(0), y(b.c))));
      g.strokeStyle = rising ? UP : DOWN;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.stroke();
      g.lineTo(x(bars.length - 1), plotH);
      g.lineTo(x(0), plotH);
      const wash = g.createLinearGradient(0, 0, 0, plotH);
      wash.addColorStop(0, rising ? "rgba(111,227,154,0.24)" : "rgba(255,138,125,0.24)");
      wash.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = wash;
      g.fill();
    } else {
      const body = Math.max(2, Math.min(13, slot * 0.64));
      bars.forEach((b, i) => {
        g.fillStyle = b.c >= b.o ? UP : DOWN;
        g.fillRect(Math.round(x(i)) - 0.5, y(b.h), 1, Math.max(1, y(b.l) - y(b.h)));
        const from = y(Math.max(b.o, b.c));
        g.fillRect(x(i) - body / 2, from, body, Math.max(1.5, y(Math.min(b.o, b.c)) - from));
      });
    }

    g.font = "600 11.5px 'Figtree Variable', Figtree, sans-serif";
    const taken = [];
    for (const { price, label, tone } of levels) {
      const at = y(price);
      if (at < 4 || at > plotH - 2) continue;
      g.strokeStyle = tone;
      g.setLineDash([5, 4]);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, at);
      g.lineTo(plotW, at);
      g.stroke();
      g.setLineDash([]);
      let row = at < 18 ? at + 10 : at - 9;
      while (taken.some((t) => Math.abs(t - row) < 15)) row += 16;
      taken.push(row);
      const w = g.measureText(label).width + 10;
      g.fillStyle = "rgba(14,8,20,0.82)";
      g.fillRect(4, row - 8, w, 16);
      g.fillStyle = tone;
      g.fillText(label, 9, row);
    }

    const at = Math.min(plotH - 9, Math.max(9, y(spot)));
    const tone = spot >= open ? UP : DOWN;
    g.fillStyle = tone;
    g.globalAlpha = 0.5;
    g.fillRect(0, Math.round(y(spot)), plotW, 1);
    g.globalAlpha = 1;
    g.beginPath();
    g.roundRect(plotW + 2, at - 10, axisW - 4, 20, 5);
    g.fill();
    g.fillStyle = "#130b1b";
    g.font = "700 12px 'Figtree Variable', Figtree, sans-serif";
    g.fillText(formatSpot(spot), plotW + 8, at + 0.5);

    shown = { bars, slot, plotW, plotH };
    const over = hover != null && hover < plotW ? Math.min(bars.length - 1, Math.max(0, Math.floor(hover / slot))) : null;
    if (over != null) {
      g.fillStyle = "rgba(255,217,138,0.45)";
      g.fillRect(Math.round(x(over)), 0, 1, plotH);
      const b = bars[over];
      const words = { Open: b.o, High: b.h, Low: b.l, Close: b.c };
      readout.replaceChildren(...Object.entries(words).map(([word, p]) => el("span", {}, [`${word} `, el("strong", { textContent: formatSpot(p) })])));
    }
    readout.hidden = over == null;
    canvas.setAttribute("aria-label", `${name} price chart. Now ${formatSpot(spot)}, between ${formatSpot(low)} and ${formatSpot(high)} over the ${RANGES[range()].label.toLowerCase()} shown.`);
  }

  canvas.addEventListener("pointermove", (e) => { hover = e.offsetX; if (shown) draw(); });
  canvas.addEventListener("pointerleave", () => { hover = null; draw(); });
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  return { node, draw, dispose: () => resize.disconnect() };
}

/** Profit or loss at expiry across the prices the underlying could plausibly reach. */
export function payoffDiagram(market, position) {
  const { contract, cost, entryPrice } = position;
  const { spot, annualVol } = market.quote(contract.symbol);
  const reach = Math.max(0.012, 2.6 * annualVol * Math.sqrt(market.years(Math.max(1, contract.expiryTick - market.tick))));
  const from = Math.min(spot, contract.strike ?? spot) * Math.exp(-reach);
  const to = Math.max(spot, contract.strike ?? spot) * Math.exp(reach);
  const W = 320;
  const H = 132;
  const points = Array.from({ length: 81 }, (_, i) => {
    const price = from + ((to - from) * i) / 80;
    return { price, pnl: expiryValue(position, price) - cost };
  });
  const best = Math.max(...points.map((p) => p.pnl));
  const top = Math.max(best, cost * 0.6) * 1.12;
  const bottom = -cost * 1.18;
  const x = (price) => ((price - from) / (to - from)) * W;
  const y = (pnl) => ((top - pnl) / (top - bottom)) * H;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.price).toFixed(1)} ${y(p.pnl).toFixed(1)}`).join("");
  const area = `${path}L${W} ${y(0).toFixed(1)}L0 ${y(0).toFixed(1)}Z`;
  const breakEven = breakEvenOf(contract, entryPrice);
  const id = `pay-${contract.contractId}`.replace(/[^\w-]/g, "");
  const mark = (price, cls) => `<path class="${cls}" d="M${x(price).toFixed(1)} 0V${H}"/>`;
  const inside = (price) => price > from && price < to;
  return el("figure", { className: "payoff" }, [
    el("div", {
      innerHTML: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Profit at expiry. Break-even at ${formatSpot(breakEven)}, most you can lose ${fmtChips(cost)}.">
        <clipPath id="${id}-up"><rect width="${W}" height="${y(0)}"/></clipPath><clipPath id="${id}-down"><rect y="${y(0)}" width="${W}" height="${H}"/></clipPath>
        <path class="payoff__win" clip-path="url(#${id}-up)" d="${area}"/><path class="payoff__lose" clip-path="url(#${id}-down)" d="${area}"/>
        <path class="payoff__zero" d="M0 ${y(0)}H${W}"/>${mark(spot, "payoff__spot")}${inside(breakEven) ? mark(breakEven, "payoff__even") : ""}
        <path class="payoff__line payoff__line--win" clip-path="url(#${id}-up)" d="${path}"/><path class="payoff__line payoff__line--lose" clip-path="url(#${id}-down)" d="${path}"/></svg>`,
    }),
    el("figcaption", {}, [
      el("span", { textContent: formatSpot(from) }),
      el("span", { className: "payoff__key", innerHTML: `<i class="is-spot"></i>Now <i class="is-even"></i>Break-even ${formatSpot(breakEven)}` }),
      el("span", { textContent: formatSpot(to) }),
    ]),
  ]);
}

/** Price the underlying has to reach at expiry for the position to return what it cost. */
export function breakEvenOf(contract, entryPrice) {
  if (contract.instrument === "future") return entryPrice;
  return contract.instrument === "call" ? contract.strike + entryPrice : contract.strike - entryPrice;
}
