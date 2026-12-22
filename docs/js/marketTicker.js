/**
 * The floor clock and the tape: moves the market one tick at a time and keeps
 * the ribbon of prices current. Everything else on the floor redraws from the
 * `onTick` callback, so there is only ever one timer.
 */
import { formatPerf, formatSpot } from "./marketSymbols.js";
import { reducedMotion } from "./settings.js";

const TICK_MS = 700;

/**
 * @param {HTMLElement} host
 * @param {import("./marketSymbols.js").Market} market
 * @param {{ el: Function, step?: () => void, onTick?: () => void, onPick?: (symbol: string) => void }} options
 *   `step` moves the market; a desk passes its own so positions settle on the same tick.
 */
export function mountMarketTicker(host, market, { el, step = () => market.step(), onTick = () => {}, onPick = () => {} }) {
  const cells = [];
  const item = ({ symbol }) => {
    const price = el("span");
    const change = el("span", { className: "market-ticker__change" });
    cells.push({ symbol, price, change });
    return el("div", { className: "market-ticker__item", onclick: () => onPick(symbol) }, [el("strong", { textContent: symbol }), price, change]);
  };
  // Two runs of the same list make the loop seamless. The watchlist carries the same prices for assistive tech.
  const runs = reducedMotion() ? 1 : 2;
  const tape = el("div", { className: "market-ticker__tape" }, Array.from({ length: runs }, () => market.symbols.map(item)).flat());
  host.replaceChildren(el("div", { className: "market-ticker", "aria-hidden": "true" }, [tape]));

  const paint = () => {
    for (const { symbol, price, change } of cells) {
      const pct = market.dayChange(symbol);
      price.textContent = formatSpot(market.quote(symbol).spot);
      change.textContent = formatPerf(pct);
      change.classList.toggle("is-down", pct < 0);
    }
    onTick();
  };
  const tick = () => { step(); paint(); };

  let timer = null;
  const ticker = {
    paint,
    /** Ticks a second as a multiple of the normal pace. Zero stops the clock. */
    setSpeed(speed) {
      window.clearInterval(timer);
      timer = speed > 0 ? window.setInterval(tick, TICK_MS / speed) : null;
    },
    stop() { ticker.setSpeed(0); },
  };
  paint();
  ticker.setSpeed(1);
  return ticker;
}
