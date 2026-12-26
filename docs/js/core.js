import { secureRandom, secureRandomInt } from "./secure-random.js";
import { attachRewardsToSession } from "./rewards.js";
import { attachHotelToSession } from "./hotel.js";
import { attachAmenitiesToSession } from "./casino-amenities.js";
import { attachClubToSession } from "./gentlemans-club.js";
import { attachPoolComplexToSession } from "./pool-complex.js";
import { attachWorldCycleToSession } from "./world-cycle.js";
import { attachBankToSession } from "./bank-account.js";
import { attachStaffOverridesToSession } from "./staff-manifest.js";
import { attachIntoxicationToSession } from "./intoxication-effects.js";
import { attachDiningToSession } from "./dining.js";
import { attachBarToSession } from "./bar.js";
import { attachBalconySmokeToSession } from "./balcony-smoke.js";
import { attachStripTravelToSession } from "./strip-destinations.js";
import {
  getActiveSlotId,
  mirrorLibraryToCache,
  readCacheLibrary,
  setActiveSlotId,
} from "./profileCache.js";
import {
  flushCasinoTime,
  formatSaveSlotPlayTimes,
  getCasinoTimeMs,
} from "./casino-time.js";

export const CASINO_NAME = "The Mandalay Bay";
export const SAVE_VERSION = 8;

export { formatSaveSlotPlayTimes, getCasinoTimeMs };

/** New arrivals start on the sidewalk and walk in through the gold doors. */
export const RPG_START_MAP = "strip_sidewalk";

/** Default RPG overworld state for pixel mode (Phase 1+). */
export function defaultRpgState(overrides = {}) {
  return {
    mapId: RPG_START_MAP,
    x: 15,
    y: 26,
    playerSprite: "weekend_warrior",
    archetype: "weekend_warrior",
    appearance: { skin: "fair", hair: "teal", outfit: "teal" },
    quests: {},
    flags: {},
    playTimeMinutes: 0,
    worldTime: 720,
    reputation: { whales: 0, staff: 0, tourists: 0 },
    inventory: [],
    dex: {},
    eggs: {},
    mapVisits: {},
    options: { muted: false, textSpeed: "normal", footsteps: true },
    ...overrides,
  };
}

/**
 * Fold a save's `rpg` blob forward to the v8 shape.
 *
 * v7 and earlier stored only position, flags, and quests; the collection
 * buckets are added empty rather than derived, and existing keys are never
 * renamed, so a v7 save loads with its progress intact. The pre-Phase-1
 * `rpgData` blob is folded in here and no longer written back out.
 * @param {object | null | undefined} rpg
 * @param {{ flags?: Record<string, boolean> } | null} [legacyRpgData]
 */
export function migrateRpgState(rpg, legacyRpgData = null) {
  const legacyFlags = legacyRpgData?.flags ?? null;
  if (!rpg) {
    if (!legacyFlags || !Object.keys(legacyFlags).length) return null;
    return { ...defaultRpgState(), mapId: "main_resort", flags: { ...legacyFlags } };
  }
  const merged = { ...defaultRpgState(), ...rpg };
  if (legacyFlags) merged.flags = { ...legacyFlags, ...merged.flags };
  // A v7 save was mid-game on the old 9-map world; keep it where it stood.
  if (!rpg.mapId) merged.mapId = "main_resort";
  if (!Array.isArray(merged.inventory)) merged.inventory = [];
  for (const key of ["dex", "eggs", "mapVisits"]) {
    if (!merged[key] || typeof merged[key] !== "object") merged[key] = {};
  }
  merged.options = { ...defaultRpgState().options, ...(rpg.options ?? {}) };
  return merged;
}

/**
 * A save from before `archetypeChosen` existed whose guest type differs from
 * the `weekend_warrior` sprite default that defaultRpgState() fills in for
 * every session. Only the character creator (or `?archetype=`) sets another
 * one, so it was an explicit pick.
 */
export function hasLegacyArchetypePick(rpg) {
  return Boolean(rpg && rpg.archetypeChosen == null && rpg.archetype
    && rpg.archetype !== defaultRpgState().archetype);
}

/**
 * True when a slot already has meaningful pixel-RPG progress.
 *
 * A blob's default archetype and flags alone don't count: defaultRpgState()
 * fills in the archetype for every session, and terminal screens (club, bank,
 * rewards, phone contacts, arcade) set `rpg.flags` without ever entering the
 * overworld. Such a slot still runs the character creator on its first RPG visit.
 */
export function hasRpgProgress(rpg) {
  if (!rpg) return false;
  if (rpg.archetypeChosen === true || hasLegacyArchetypePick(rpg)) return true;
  const visits = rpg.mapVisits && Object.keys(rpg.mapVisits).length > 0;
  const eggs = rpg.eggs && Object.keys(rpg.eggs).length > 0;
  const quests = rpg.quests && Object.values(rpg.quests).some(
    (q) => q?.complete || (q?.progress ?? 0) > 0,
  );
  return Boolean(visits || eggs || quests);
}

/** True when the session has casino-terminal progress worth carrying into RPG. */
export function hasCasinoProfileProgress(session) {
  if (!session) return false;
  const stats = session.activityStats ?? {};
  if (Object.values(stats).some((s) => (s?.visits ?? 0) > 0 || (s?.handsOrBets ?? 0) > 0)) {
    return true;
  }
  if ((session.casinoTimeMs ?? 0) > 0) return true;
  if (session.hotel?.foundReservation || session.hotel?.reachedRoom) return true;
  if ((session.rewards?.lifetimeWagered ?? 0) > 0) return true;
  if (session.wallet?.transactions.some((row) => row.kind === TransactionKind.SPEND)) return true;
  if ((session.amenities?.purchasedItems?.length ?? 0) > 0) return true;
  return false;
}

/** Slot was played in the casino but has not entered the resort walk yet. */
export function isCasinoOnlyProfile(session) {
  return hasCasinoProfileProgress(session) && !hasRpgProgress(session.rpg);
}

/**
 * Prepare a shared save slot for the resort walk without erasing casino progress.
 * @returns {{ session: PlayerSession, importedFromCasino: boolean, needsCharacterSetup: boolean }}
 */
export function bootstrapSessionForRpg(session) {
  const needsCharacterSetup = !hasRpgProgress(session.rpg);
  const importedFromCasino = needsCharacterSetup && hasCasinoProfileProgress(session);
  const rpg = session.ensureRpgState();
  // defaultRpgState() fills archetype/appearance; strip them for first-time RPG
  // entry so casino-only slots stay "needs setup" until the character creator runs.
  if (needsCharacterSetup) {
    rpg.archetype = null;
    rpg.appearance = null;
  }
  if (rpg.worldTime == null) rpg.worldTime = 720;
  if (!rpg.reputation) rpg.reputation = { whales: 0, staff: 0, tourists: 0 };
  if (!Array.isArray(rpg.inventory)) rpg.inventory = [];
  for (const key of ["dex", "eggs", "mapVisits"]) {
    if (!rpg[key] || typeof rpg[key] !== "object") rpg[key] = {};
  }
  if (!rpg.options) rpg.options = { ...defaultRpgState().options };
  return { session, importedFromCasino, needsCharacterSetup };
}

export const TransactionKind = {
  BUY_IN: "buy_in",
  CASH_OUT: "cash_out",
  WAGER: "wager",
  WIN: "win",
  PUSH: "push",
  REFUND: "refund",
  /** Promotional chips (pit-boss free play): not a win, not a buy-in. */
  COMP: "comp",
  /** Bought from the resort, or money back on it (then the amount is positive): never a bet. */
  SPEND: "spend",
};

/**
 * Ledger places that sell things. Their rows are spending unless the caller says WAGER or WIN,
 * as the ring toss and the club's card table do. Mirrors SERVICES in mandalay_bay/chips.py.
 */
const SERVICES = new Set(["hotel", "dining", "bar", "shopping", "spa", "pool", "gentlemans_club", "limo", "rideshare", "strip", "phone"]);

export function fmtChips(amount) {
  return `$${Number(amount).toLocaleString("en-US")}`;
}

export function signedChips(value) {
  if (value > 0) return `+${fmtChips(value)}`;
  if (value < 0) return `-${fmtChips(Math.abs(value))}`;
  return fmtChips(0);
}

export { secureRandom, secureRandomInt };

/** Newest ledger rows kept in a save. Older ones live on as totals, so a long
 *  career still fits in browser storage. */
export const LEDGER_LIMIT = 400;

const isPlay = (kind) => ![TransactionKind.BUY_IN, TransactionKind.CASH_OUT, TransactionKind.SPEND].includes(kind);

export class ChipWallet {
  constructor(balance = 1000) {
    if (!Number.isFinite(balance) || balance < 0) throw new Error("Chip balance must be finite and nonnegative");
    this.balance = balance;
    this.transactions = [];
    /** Totals of the rows that have left the ledger. */
    this.archived = { count: 0, wagered: 0, net: 0 };
  }

  _trim() {
    for (const row of this.transactions.splice(0, Math.max(0, this.transactions.length - LEDGER_LIMIT))) {
      this.archived.count += 1;
      if (row.kind === TransactionKind.WAGER) this.archived.wagered += Math.abs(row.amount);
      if (isPlay(row.kind)) this.archived.net += row.amount;
    }
  }

  _record(kind, amount, activity, description) {
    this.transactions.push({
      timestamp: new Date().toISOString(),
      kind,
      amount,
      activity,
      description,
      balanceAfter: this.balance,
    });
    // Trimming in batches keeps settling a bet cheap.
    if (this.transactions.length > LEDGER_LIMIT * 1.25) this._trim();
  }

  canAfford(amount) {
    return Number.isFinite(amount) && amount > 0 && this.balance >= amount;
  }

  debit(amount, activity, description, kind = SERVICES.has(activity) ? TransactionKind.SPEND : TransactionKind.WAGER) {
    if (!this.canAfford(amount)) return false;
    this.balance -= amount;
    this._record(kind, -amount, activity, description);
    return true;
  }

  credit(amount, activity, description, kind = SERVICES.has(activity) ? TransactionKind.SPEND : TransactionKind.WIN) {
    if (!Number.isFinite(amount) || !Number.isFinite(this.balance + amount)) throw new Error("Credit must be finite");
    if (amount <= 0) return;
    this.balance += amount;
    this._record(kind, amount, activity, description);
  }

  buyIn(amount) {
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(this.balance + amount)) throw new Error("Buy-in must be positive and finite");
    this.balance += amount;
    this._record(TransactionKind.BUY_IN, amount, "cashier", `Purchased ${fmtChips(amount)} in chips`);
  }

  cashOut(amount) {
    if (!this.canAfford(amount)) return false;
    this.balance -= amount;
    this._record(TransactionKind.CASH_OUT, -amount, "cashier", `Cashed out ${fmtChips(amount)} in chips`);
    return true;
  }

  syncBalance(newBalance, activity, description) {
    if (!Number.isFinite(newBalance) || newBalance < 0) throw new Error("Chip balance must be finite and nonnegative");
    const delta = newBalance - this.balance;
    if (delta > 0) {
      this.credit(delta, activity, description);
    } else if (delta < 0) {
      if (!this.debit(-delta, activity, description)) {
        this.balance = newBalance;
        this._record(TransactionKind.WAGER, delta, activity, description);
      }
    }
  }

  /** Lifetime result of play, leaving out chips bought, cashed and spent around the resort. */
  get netSession() {
    return this.transactions.reduce((sum, t) => sum + (isPlay(t.kind) ? t.amount : 0), this.archived.net);
  }

  /** Lifetime chips bet on games. */
  get totalWagered() {
    return this.transactions.reduce((sum, t) => sum + (t.kind === TransactionKind.WAGER ? Math.abs(t.amount) : 0), this.archived.wagered);
  }

  recentTransactions(limit = 10) {
    return this.transactions.slice(-limit);
  }

  toJSON() {
    return { balance: this.balance, transactions: this.transactions, archived: this.archived };
  }

  static fromJSON(data) {
    const w = new ChipWallet(data.balance ?? 1000);
    w.transactions = data.transactions ?? [];
    w.archived = { ...w.archived, ...data.archived };
    w._trim();
    return w;
  }
}

export class ActivityStats {
  constructor() {
    this.visits = 0;
    this.handsOrBets = 0;
    this.netWinnings = 0;
  }
}

export class PlayerSession {
  constructor({
    playerName = "Guest",
    chips = 1000,
    useColor = true,
    useUnicode = true,
    slotId = null,
    slotLabel = "",
  } = {}) {
    this.playerName = playerName;
    this.wallet = new ChipWallet(chips);
    this.useColor = useColor;
    this.useUnicode = useUnicode;
    this.activityStats = {};
    this.slotId = slotId;
    this.slotLabel = slotLabel;
    this.sportsbookData = null;
    this.tradingDeskData = null;
    this.arcadeData = null;
    this.rpg = null;
    this.rewards = null;
    this.hotel = null;
    this.amenities = null;
    this.gentlemansClub = null;
    this.poolComplex = null;
    this.worldCycle = null;
    this.intoxication = null;
    this.dining = null;
    this.balconySmoke = null;
    this.progressivePools = {};
    this.horseRacingCustomNames = null;
    this.horseRacingNameOffset = 0;
    this.horseRacingSpriteOffset = 0;
    this.bank = null;
    this.staffOverrides = null;
    this.casinoTimeMs = 0;
    // Chips parked on a live Hold'em table. Persisted so a reload/crash can
    // return the remaining stack instead of losing every chip on the felt.
    this.holdemEscrow = 0;
    /** What each table has to tell the player next time, see while-away.js. */
    this.tableWords = {};
  }

  statFor(activity) {
    if (!this.activityStats[activity]) {
      this.activityStats[activity] = new ActivityStats();
    }
    return this.activityStats[activity];
  }

  recordVisit(activity) {
    this.statFor(activity).visits += 1;
  }

  recordResult(activity, net, bets = 1) {
    const stats = this.statFor(activity);
    stats.handsOrBets += bets;
    stats.netWinnings += net;
  }

  ensureRpgState() {
    if (!this.rpg) this.rpg = defaultRpgState();
    return this.rpg;
  }

  toJSON() {
    const payload = {
      version: SAVE_VERSION,
      playerName: this.playerName,
      slotId: this.slotId,
      slotLabel: this.slotLabel,
      wallet: this.wallet.toJSON(),
      useColor: this.useColor,
      useUnicode: this.useUnicode,
      activityStats: this.activityStats,
      sportsbook: this.sportsbookData ?? null,
      tradingDesk: this.tradingDeskData ?? null,
      arcade: this.arcadeData ?? null,
      progressivePools: this.progressivePools ?? {},
      horseRacingCustomNames: this.horseRacingCustomNames ?? null,
      horseRacingNameOffset: this.horseRacingNameOffset ?? 0,
      horseRacingSpriteOffset: this.horseRacingSpriteOffset ?? 0,
      bank: this.bank?.toJSON?.() ?? null,
      staffOverrides: this.staffOverrides ?? null,
      casinoTimeMs: this.casinoTimeMs ?? 0,
      holdemEscrow: this.holdemEscrow ?? 0,
    };
    if (Object.keys(this.tableWords).length) payload.tableWords = this.tableWords;
    if (this.rpg) payload.rpg = this.rpg;
    if (this.rewards) payload.rewards = this.rewards;
    if (this.hotel) payload.hotel = this.hotel;
    if (this.amenities) payload.amenities = this.amenities;
    if (this.gentlemansClub) payload.gentlemansClub = this.gentlemansClub;
    if (this.poolComplex) payload.poolComplex = this.poolComplex;
    if (this.worldCycle) payload.worldCycle = this.worldCycle;
    if (this.intoxication) payload.intoxication = this.intoxication;
    if (this.dining) payload.dining = this.dining;
    if (this.bar) payload.bar = this.bar;
    if (this.balconySmoke) payload.balconySmoke = this.balconySmoke;
    if (this.stripTravel) payload.stripTravel = this.stripTravel;
    return payload;
  }

  static fromJSON(data) {
    const s = new PlayerSession({
      playerName: data.playerName ?? "Guest",
      chips: data.wallet?.balance ?? 1000,
      useColor: data.useColor ?? true,
      useUnicode: data.useUnicode ?? true,
      slotId: data.slotId ?? null,
      slotLabel: data.slotLabel ?? "",
    });
    s.wallet = ChipWallet.fromJSON(data.wallet ?? { balance: 1000, transactions: [] });
    s.activityStats = data.activityStats ?? {};
    s.sportsbookData = data.sportsbook ?? null;
    s.tradingDeskData = data.tradingDesk ?? null;
    s.arcadeData = data.arcade ?? null;
    s.progressivePools = data.progressivePools ?? {};
    s.horseRacingCustomNames = data.horseRacingCustomNames ?? null;
    s.horseRacingNameOffset = data.horseRacingNameOffset ?? 0;
    s.horseRacingSpriteOffset = data.horseRacingSpriteOffset ?? 0;
    s.rpg = migrateRpgState(data.rpg, data.rpgData);
    attachRewardsToSession(s, data);
    attachHotelToSession(s, data);
    attachAmenitiesToSession(s, data);
    attachClubToSession(s, data);
    attachPoolComplexToSession(s, data);
    attachWorldCycleToSession(s, data);
    attachBankToSession(s, data);
    attachStaffOverridesToSession(s, data);
    attachIntoxicationToSession(s, data);
    attachDiningToSession(s, data);
    attachBarToSession(s, data);
    attachBalconySmokeToSession(s, data);
    attachStripTravelToSession(s, data);
    s.casinoTimeMs = data.casinoTimeMs ?? 0;
    const escrow = Number(data.holdemEscrow);
    s.holdemEscrow = Number.isFinite(escrow) && escrow > 0 ? Math.floor(escrow) : 0;
    s.tableWords = Object.fromEntries(Object.entries(data.tableWords ?? {}).filter(([, line]) => typeof line === "string"));
    return s;
  }
}

export const MAX_SLOTS = 5;
const LIBRARY_KEY = "mandalay-bay-library";

function emptyLibrary() {
  return { recent: [], summaries: {}, slots: {} };
}

function normalizeLibrary(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  for (const key of ["slots", "summaries"]) {
    if (key in data && (!data[key] || typeof data[key] !== "object" || Array.isArray(data[key]))) return null;
  }
  if ("recent" in data && !Array.isArray(data.recent)) return null;
  const lib = { ...emptyLibrary(), ...data };
  lib.slots = Object.fromEntries(Object.entries(data.slots ?? {}).filter(
    ([key, value]) => /^[1-5]$/.test(key) && value && typeof value === "object" && !Array.isArray(value),
  ));
  lib.summaries = Object.fromEntries(Object.entries(data.summaries ?? {}).filter(
    ([key, value]) => /^[1-5]$/.test(key) && value && typeof value === "object" && !Array.isArray(value),
  ));
  lib.recent = [...new Set((data.recent ?? []).filter((id) => Number.isInteger(id) && id >= 1 && id <= MAX_SLOTS))];
  return lib;
}

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (raw) {
      const lib = normalizeLibrary(JSON.parse(raw));
      if (lib) return lib;
    }
  } catch {
    /* ignore corrupt data */
  }
  migrateLegacySession();
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (raw) {
      const lib = normalizeLibrary(JSON.parse(raw));
      if (lib) return lib;
    }
  } catch {
    /* ignore */
  }
  const lib = normalizeLibrary(readCacheLibrary());
  if (lib) {
    writeLibrary(lib);
    return lib;
  }
  return emptyLibrary();
}

function migrateLegacySession() {
  const LEGACY = "mandalay-bay-session";
  try {
    const raw = localStorage.getItem(LEGACY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const lib = emptyLibrary();
    lib.slots["1"] = { ...data, slotId: 1, slotLabel: data.slotLabel ?? "Slot 1" };
    lib.summaries["1"] = {
      label: "Slot 1",
      playerName: data.playerName ?? "Guest",
      balance: data.wallet?.balance ?? 1000,
      updatedAt: new Date().toISOString(),
    };
    lib.recent = [1];
    writeLibrary(lib);
    localStorage.removeItem(LEGACY);
  } catch {
    /* ignore */
  }
}

function writeLibrary(lib) {
  // Serialise once: the mirror cache holds the same payload, so re-stringifying
  // it there would double the cost of every save.
  let raw = null;
  let saved = false;
  try {
    raw = JSON.stringify(lib);
    localStorage.setItem(LIBRARY_KEY, raw);
    saved = true;
  } catch {
    /* The independent cache can still succeed when the main key fails. */
  }
  mirrorLibraryToCache(lib, raw);
  return saved;
}

function touchRecent(lib, slotId) {
  lib.recent = lib.recent.filter((id) => id !== slotId);
  lib.recent.unshift(slotId);
  lib.recent = lib.recent.slice(0, MAX_SLOTS);
}

function updateSummary(lib, session) {
  if (session.slotId == null) return;
  lib.summaries[String(session.slotId)] = {
    label: session.slotLabel || `Slot ${session.slotId}`,
    playerName: session.playerName,
    balance: session.wallet.balance,
    updatedAt: new Date().toISOString(),
    casinoTimeMs: session.casinoTimeMs ?? 0,
    hasRpgProgress: hasRpgProgress(session.rpg),
  };
}

export function listSlots() {
  const lib = loadLibrary();
  const slots = [];
  for (let id = 1; id <= MAX_SLOTS; id++) {
    const key = String(id);
    const occupied = Boolean(lib.slots[key]);
    const meta = lib.summaries[key] ?? {};
    slots.push({
      slotId: id,
      label: occupied ? (meta.label ?? `Slot ${id}`) : `Slot ${id} (empty)`,
      playerName: meta.playerName ?? "",
      balance: meta.balance ?? 0,
      updatedAt: meta.updatedAt ?? null,
      casinoTimeMs: meta.casinoTimeMs ?? 0,
      hasRpgProgress: meta.hasRpgProgress ?? false,
      occupied,
    });
  }
  return slots;
}

export function recentSlots() {
  const lib = loadLibrary();
  const byId = Object.fromEntries(listSlots().filter((s) => s.occupied).map((s) => [s.slotId, s]));
  const ordered = [];
  for (const id of lib.recent) {
    if (byId[id]) ordered.push(byId[id]);
  }
  for (const slot of listSlots()) {
    if (slot.occupied && !lib.recent.includes(slot.slotId)) ordered.push(slot);
  }
  return ordered;
}

function validateSlotId(slotId) {
  if (!Number.isInteger(slotId) || slotId < 1 || slotId > MAX_SLOTS) throw new Error(`slotId must be between 1 and ${MAX_SLOTS}`);
}

/**
 * A saved table stack means the tab closed mid-session. The table itself is
 * not persisted, so return the last known stack and clear the marker.
 * Returns true when there was one, and the caller stores the result.
 */
function recoverTableStack(session) {
  const { holdemEscrow: stack } = session;
  if (stack <= 0) return false;
  session.wallet.credit(stack, "holdem", "Hold'em table stack recovered");
  session.holdemEscrow = 0;
  session.tableWords["holdem-play"] = `Your hold'em table closed while you were away. The ${fmtChips(stack)} you had left there is back with your chips.`;
  return true;
}

export function loadSlot(slotId) {
  validateSlotId(slotId);
  const lib = loadLibrary();
  const raw = lib.slots[String(slotId)];
  if (!raw) return null;
  let session;
  try {
    session = PlayerSession.fromJSON(raw);
  } catch {
    return null;
  }
  session.slotId = slotId;
  if (recoverTableStack(session)) lib.slots[String(slotId)] = session.toJSON();
  touchRecent(lib, slotId);
  writeLibrary(lib);
  setActiveSlotId(slotId);
  return session;
}

/** Write the session to its slot. Returns false when nothing reached the browser's storage. */
export function saveSlot(session) {
  if (session.slotId == null) return false;
  validateSlotId(session.slotId);
  flushCasinoTime(session);
  const lib = loadLibrary();
  lib.slots[String(session.slotId)] = session.toJSON();
  updateSummary(lib, session);
  touchRecent(lib, session.slotId);
  const saved = writeLibrary(lib);
  setActiveSlotId(session.slotId);
  return saved;
}

export function deleteSlot(slotId) {
  validateSlotId(slotId);
  const lib = loadLibrary();
  delete lib.slots[String(slotId)];
  delete lib.summaries[String(slotId)];
  lib.recent = lib.recent.filter((id) => id !== slotId);
  writeLibrary(lib);
  if (getActiveSlotId() === slotId) {
    const next = lib.recent.find((id) => lib.slots[String(id)]);
    setActiveSlotId(next ?? null);
  }
}

/** Load the last remembered casino profile, or the most recent save. */
export function loadActiveProfile() {
  const preferred = getActiveSlotId();
  if (preferred != null) {
    const session = loadSlot(preferred);
    if (session) return session;
  }
  const recent = recentSlots();
  for (const slot of recent) {
    const session = loadSlot(slot.slotId);
    if (session) return session;
  }
  return null;
}

export function createSlot(slotId, { playerName = "Guest", chips = 1000, label = "", useColor = true, useUnicode = true } = {}) {
  const session = new PlayerSession({
    playerName,
    chips,
    useColor,
    useUnicode,
    slotId,
    slotLabel: label || `Slot ${slotId}`,
  });
  saveSlot(session);
  return session;
}

export function formatSaveTime(iso) {
  const when = new Date(iso ?? NaN);
  if (Number.isNaN(when.getTime())) return "never";
  return when.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function createGuestSession({ playerName = "Guest", chips = 1000, useColor = true, useUnicode = true } = {}) {
  return new PlayerSession({
    playerName,
    chips,
    useColor,
    useUnicode,
    slotId: null,
    slotLabel: "Guest visit (no save)",
  });
}

const GUEST_VISIT_KEY = "mandalay-bay-guest-visit";

/** Keep a guest's visit for this browser tab, so the casino and the walk can hand it over. */
export function keepGuestVisit(session) {
  try {
    sessionStorage.setItem(GUEST_VISIT_KEY, JSON.stringify(session.toJSON()));
  } catch {
    /* storage blocked: the other side starts a new guest */
  }
}

/** The visit this tab is carrying, or null. */
export function loadGuestVisit() {
  try {
    const data = JSON.parse(sessionStorage.getItem(GUEST_VISIT_KEY));
    if (!data || data.slotId != null) return null;
    const session = PlayerSession.fromJSON(data);
    if (recoverTableStack(session)) keepGuestVisit(session);
    return session;
  } catch {
    return null;
  }
}

export const ACTIVITIES = {
  blackjack: {
    id: "blackjack",
    name: "Blackjack",
    floor: "Table Games",
    minBet: 10,
    description: "Classic 21 with solo or full-table play. 3:2 blackjack, split, double, insurance.",
  },
  holdem: {
    id: "holdem",
    name: "Texas Hold'em",
    floor: "Table Games",
    minBet: 10,
    description: "No-limit Hold'em against one to four players, from the blinds to the showdown.",
  },
  roulette: {
    id: "roulette",
    name: "Mandalay Roulette",
    floor: "Table Games",
    minBet: 5,
    description: "Single-zero wheel with every inside and outside bet.",
  },
  craps: {
    id: "craps",
    name: "Mandalay Craps",
    floor: "Table Games",
    minBet: 5,
    description: "Pass, come, place, buy, lay, field, hardways and props, with 3-4-5x odds.",
  },
  slots: {
    id: "slots",
    name: "Mandalay Bay Slots",
    floor: "Slot Machines",
    minBet: 1,
    description: "Three-reel and video cabinets, from penny slots to linked progressives.",
  },
  lottery: {
    id: "lottery",
    name: "Mandalay Lottery",
    floor: "Lottery Counter",
    minBet: 2,
    description: "Pick 3, Pick 4, two jackpot draws and instant scratchers.",
  },
  sportsbook: {
    id: "sportsbook",
    name: "Mandalay Sports Book",
    floor: "Sports Book",
    minBet: 10,
    description: "Games, matches, golf and fights with spreads, totals, props, parlays and futures, plus prediction markets.",
  },
  trading_desk: {
    id: "trading_desk",
    name: "Mandalay Markets",
    floor: "Trading Floor",
    minBet: 25,
    description: "Futures and call/put options on NYSE equities, commodities, and crypto contracts.",
  },
  arcade: {
    id: "arcade",
    name: "Mandalay Arcade",
    floor: "Arcade Alley",
    minBet: 5,
    description: "Arcade cabinets that pay in prize tickets: Strip Cross, Neon Invaders, Breakout and Showgirl Beat.",
  },
  horse_racing: {
    id: "horse_racing",
    name: "Mandalay Racing",
    floor: "Racing Pavilion",
    minBet: 5,
    description: "Thoroughbred racing with win, place, show and exotic bets.",
  },
  dressage: {
    id: "dressage",
    name: "Dressage Arena",
    floor: "Equestrian Arena",
    minBet: 5,
    description: "Five judges mark every movement. Bet on the horse and rider they place highest.",
  },
  jumper: {
    id: "jumper",
    name: "Show Jumping",
    floor: "Equestrian Arena",
    minBet: 5,
    description: "Show jumping against the clock. Bet on clear rounds and podium finishes.",
  },
};

export const FLOOR_ORDER = [
  "Table Games",
  "Slot Machines",
  "Lottery Counter",
  "Sports Book",
  "Trading Floor",
  "Arcade Alley",
  "Racing Pavilion",
  "Equestrian Arena",
];
