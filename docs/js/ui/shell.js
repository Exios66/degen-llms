// Shared by the casino and the resort walk, so a screen is built the same way in both.
import { fmtChips } from "../core.js";
import { ensureBank } from "../bank-account.js";

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "className") node.className = v;
    else if (k === "textContent") node.textContent = v;
    else if (k === "innerHTML") node.innerHTML = v;
    else if (k === "disabled" || k === "checked" || k === "selected") node[k] = Boolean(v);
    else if (k.startsWith("on")) node[k.toLowerCase()] = v;
    else node.setAttribute(k, v);
  }
  for (const child of children) {
    if (typeof child === "string") node.appendChild(document.createTextNode(child));
    else if (child) node.appendChild(child);
  }
  return node;
}

export function banner(title) {
  return el("div", { className: "banner" }, [el("h1", { textContent: title })]);
}

/**
 * View stack shared by the casino and the walk's game panel.
 * `stack` is mutated in place so consumers can hold a stable reference.
 */
export function createViewStack({ persist = () => {}, render = () => {}, initial = [] } = {}) {
  const stack = [...initial];

  function popToView(name) {
    while (stack.length > 1 && stack[stack.length - 1].name !== name) {
      stack.pop();
    }
  }

  /** Pop back to an ancestor view (or the root if missing), then re-render. */
  function navigateTo(name, { doPersist = true } = {}) {
    popToView(name);
    if (stack[stack.length - 1]?.name !== name) {
      stack.push({ name, data: {} });
    }
    if (doPersist) persist();
    render();
  }

  function pushView(name, data = {}) {
    stack.push({ name, data });
    render();
  }

  function popView() {
    if (stack.length > 1) stack.pop();
  }

  function goBack({ doPersist = true } = {}) {
    popView();
    if (doPersist) persist();
    render();
  }

  function reset(entries) {
    stack.length = 0;
    stack.push(...entries);
  }

  function current() {
    return stack[stack.length - 1] ?? null;
  }

  return { stack, popToView, navigateTo, pushView, popView, goBack, reset, current };
}

/**
 * Session-bound rendering helpers. `ctx` must expose a live `session` getter,
 * a `render()` callback, and the shared `runtime` state bag.
 */
export function createShell(ctx) {
  let statusMessage = null;
  let statusAt = 0;
  // Side notes (e.g. a pit-boss comp) that ride along with whatever status the
  // caller shows next instead of being overwritten by it; once displayed, the
  // next status message retires them.
  let statusNotes = [];

  function showStatus(text, type = "success") {
    statusNotes = statusNotes.filter((note) => !note.shown);
    statusMessage = { text, type };
    statusAt = performance.now();
    ctx.render();
  }

  function addStatusNote(text) {
    if (text) statusNotes.push({ text, shown: false });
  }

  function clearStatus() {
    statusMessage = null;
    statusNotes = [];
  }

  /** Moving to another screen drops a message already read; one set on the way there stays. */
  function retireStatus() {
    if (statusMessage && performance.now() - statusAt < 1000) return;
    statusMessage = null;
    statusNotes = statusNotes.filter((note) => !note.shown);
  }

  function statusBanner() {
    if (!statusMessage && !statusNotes.length) return null;
    const type = statusMessage?.type ?? "success";
    for (const note of statusNotes) note.shown = true;
    const text = [statusMessage?.text, ...statusNotes.map((note) => note.text)].filter(Boolean).join(" · ");
    return el("div", {
      className: `status-banner ${type}`,
      role: "status",
    }, [
      el("span", { textContent: text }),
      el("button", {
        className: "status-dismiss",
        textContent: "×",
        "aria-label": "Dismiss",
        onclick: () => { clearStatus(); ctx.render(); },
      }),
    ]);
  }

  function chipLine() {
    // The casino's top bar already shows chips and bank on every screen.
    if (ctx.hasHud) return document.createDocumentFragment();
    const bank = ensureBank(ctx.session);
    // The walk's panel bar shows the chips, so only a bank with money in it is news.
    if (ctx.barShowsChips && !bank.balance) return document.createDocumentFragment();
    const name = bank.accountName || "Private Offshore Account";
    // Avoid repeating "offshore/off-strip" when the account name already says it.
    const suffix = /off[-\s]?strip|offshore/i.test(name) ? "" : " (offshore)";
    return el("div", { className: "chip-line-wrap" }, [
      ctx.barShowsChips ? null : el("p", {
        className: "chip-line chip-pulse",
        "data-chip-balance": String(ctx.session.wallet.balance),
        textContent: `Floor chips: ${fmtChips(ctx.session.wallet.balance)}`,
      }),
      el("p", {
        className: "bank-line dim",
        textContent: `${name}: ${fmtChips(bank.balance)}${suffix}`,
      }),
    ]);
  }

  return {
    el,
    banner,
    showStatus,
    addStatusNote,
    clearStatus,
    retireStatus,
    statusBanner,
    chipLine,
  };
}

/** Fresh shared runtime state bag used by the renderer factories. */
export function createRuntime(overrides = {}) {
  return {
    stakeTier: null,
    venue: null,
    salonActivityMin: null,
    clubLog: [],
    activeTableDealer: null,
    sportsbook: null,
    tradingDesk: null,
    marketTicker: null,
    arcade: { sessionNet: 0, plays: 0 },
    blackjackGame: null,
    blackjackSessionNet: 0,
    slots: { machine: null, sessionNet: 0, spins: 0, tier: null, lastBet: null },
    slotsSpinTimers: [],
    holdem: null,
    roulette: {
      sessionNet: 0, spins: 0, lastNumber: null, spinning: false, tier: null,
      history: [], historyPulse: false, lastWager: null,
    },
    craps: {
      table: null, sessionNet: 0, rolls: 0, tier: null,
      lineBet: null, hardways: {}, lastWager: null, log: [],
    },
    lottery: {
      sessionNet: 0,
      tickets: 0,
      lastResult: null,
      lastTicketId: "pick3",
      tier: null,
      luckyPicks: [],
      powerball: null,
      drawing: false,
      scratching: false,
      winTier: null,
    },
    lotteryDrawTimers: [],
    horseRacing: { card: null, tier: null },
    dressage: { card: null, tier: null },
    jumper: { card: null, tier: null },
    ...overrides,
  };
}
