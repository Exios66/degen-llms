/**
 * The PAR sheet: every slot machine worked out exactly, by walking all the
 * combinations of its reel strips and the full tree of its feature.
 */
import { MACHINES, isFeatureLine, lineHit, machineForTier, rollFeature, spinReels } from "../slots.js";
import { TIER_ORDER, getTier, jackpotQualifyingBet } from "../stakes.js";

/* A distribution is a Map from prize (in bets) to its probability. */
const NOTHING = new Map([[0, 1]]);
const add = (dist, prize, p) => dist.set(prize, (dist.get(prize) ?? 0) + p);

function combine(a, b) {
  const out = new Map();
  for (const [x, p] of a) for (const [y, q] of b) add(out, x + y, p * q);
  return out;
}

const repeat = (dist, times) => Array.from({ length: times }).reduce((acc) => combine(acc, dist), NOTHING);

/** Mean and standard deviation of a distribution. */
export function moments(dist) {
  let mean = 0;
  let square = 0;
  for (const [x, p] of dist) { mean += x * p; square += x * x * p; }
  return { mean, sd: Math.sqrt(Math.max(0, square - mean * mean)) };
}

/** Prize for taking `picks` of a shuffled set, by counting subsets. */
function pickDistribution({ picks, prizes }) {
  const bySize = [new Map([[0, 1]]), ...Array.from({ length: picks }, () => new Map())];
  for (const prize of prizes) {
    for (let size = picks; size > 0; size -= 1) {
      for (const [total, ways] of bySize[size - 1]) add(bySize[size], total + prize, ways);
    }
  }
  const all = [...bySize[picks].values()].reduce((a, b) => a + b, 0);
  return new Map([...bySize[picks]].map(([total, ways]) => [total, ways / all]));
}

const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i += 1) r = (r * (n - i)) / (i + 1); return r; };

/** Chance of ending Hold and Spin with each number of coins on the board. */
function coinCounts({ cells, start, respins, landChance }) {
  const p = landChance / 100;
  const seen = new Map();
  const walk = (n, left) => {
    if (n === cells || left === 0) return new Map([[n, 1]]);
    const key = `${n}:${left}`;
    if (seen.has(key)) return seen.get(key);
    const out = new Map();
    for (let k = 0; k <= cells - n; k += 1) {
      const chance = choose(cells - n, k) * p ** k * (1 - p) ** (cells - n - k);
      for (const [end, q] of walk(n + k, k ? respins : left - 1)) add(out, end, chance * q);
    }
    seen.set(key, out);
    return out;
  };
  return walk(start, respins);
}

function holdDistribution(feature) {
  const weight = feature.coins.reduce((s, c) => s + c.weight, 0);
  const coin = new Map(feature.coins.map((c) => [c.pays, c.weight / weight]));
  const out = new Map();
  for (const [n, p] of coinCounts(feature)) {
    const bonus = n === feature.cells ? feature.full : 0;
    for (const [total, q] of repeat(coin, n)) add(out, total + bonus, p * q);
  }
  return out;
}

/** Everything a machine's feature can pay, in bets. `lines` is one spin's line pays. */
function featureDistribution(feature, lines) {
  if (feature.kind === "wheel") {
    const out = new Map();
    for (const prize of feature.segments) add(out, prize, 1 / feature.segments.length);
    return out;
  }
  if (feature.kind === "pick") return feature.rounds.map(pickDistribution).reduce(combine, NOTHING);
  if (feature.kind === "holdSpin") return holdDistribution(feature);
  const out = new Map();
  for (const [x, p] of repeat(lines, feature.games)) add(out, Math.max(feature.atLeast, x * feature.multiplier), p);
  return out;
}

const sheets = new Map();

/** The parts of a machine's sheet that do not depend on the bet. */
function stripSheet(machine, tierId) {
  const key = `${machine.id}:${tierId}`;
  if (sheets.has(key)) return sheets.get(key);
  const m = machineForTier(machine, tierId);
  const stops = m.symbols.reduce((s, x) => s + x.weight, 0);
  const lines = new Map();
  const rows = new Map();
  let featureChance = 0;
  let jackpotChance = 0;
  for (const a of m.symbols) for (const b of m.symbols) for (const c of m.symbols) {
    const p = (a.weight * b.weight * c.weight) / stops ** 3;
    const reels = [a, b, c];
    const hit = lineHit(reels, m);
    add(lines, hit?.pays ?? 0, p);
    if (hit) add(rows, hit.key, p);
    if (isFeatureLine(reels, m)) featureChance += p;
    if (m.jackpotKey === reels.map((r) => r.name).join("|")) jackpotChance += p;
  }
  let feature = null;
  if (m.feature) {
    const dist = featureDistribution(m.feature, lines);
    feature = { chance: featureChance, dist, ...moments(dist), top: Math.max(...dist.keys()) };
  }
  const sheet = { stops, lines, rows, feature, jackpotChance };
  sheets.set(key, sheet);
  return sheet;
}

/** Net effect of one spin in bets: every line, the feature and, if it qualifies, the pool. */
function spinDistribution(machine, sheet, poolInBets) {
  const dist = new Map(sheet.lines);
  if (sheet.feature) {
    dist.set(0, dist.get(0) - sheet.feature.chance);
    for (const [x, p] of sheet.feature.dist) add(dist, x, p * sheet.feature.chance);
  }
  if (poolInBets != null) {
    const line = machine.paytable[machine.jackpotKey] ?? 0;
    dist.set(line, dist.get(line) - sheet.jackpotChance);
    add(dist, Math.max(line, poolInBets), sheet.jackpotChance);
  }
  return dist;
}

/**
 * A machine at a tier and bet. `rtp` counts the feature, the jackpot at its
 * seed and the share of each bet that feeds the pool, for bets that can win it.
 */
export function machineOdds(machine, tierId = "penny", bet = null) {
  const tier = getTier(tierId);
  const qualifying = jackpotQualifyingBet(machine, tier);
  const stake = bet ?? qualifying;
  const sheet = stripSheet(machine, tier.id);
  const plays = Boolean(machine.progressive) && (!machine.jackpotRequiresMaxBet || stake >= qualifying);
  const dist = spinDistribution(machine, sheet, plays ? machine.progressiveSeed / stake : null);
  const { mean, sd } = moments(dist);
  const line = machine.paytable[machine.jackpotKey] ?? 0;
  const base = mean - (plays ? sheet.jackpotChance * Math.max(line, machine.progressiveSeed / stake) : 0);
  return {
    stake, qualifying, dist, sd, stops: sheet.stops,
    rtp: mean + (plays ? machine.progressiveContributionRate : 0),
    hit: 1 - dist.get(0),
    beatsBet: [...dist].reduce((s, [x, p]) => s + (x > 1 ? p : 0), 0),
    top: Math.max(...dist.keys()),
    rows: sheet.rows,
    feature: sheet.feature,
    jackpot: machine.progressive ? { chance: sheet.jackpotChance, plays, breakEven: ((1 - base) * qualifying) / sheet.jackpotChance } : null,
  };
}

const chips = (n) => `$${n.toLocaleString("en-US")}`;
const machineById = (id) => MACHINES.find((m) => m.id === id);
const bestPay = (odds) => `up to ${Math.round(odds.top).toLocaleString("en-US")}x`;
const METHOD = "Worked out exactly by walking every combination of the machine's reel strips, and every way its feature can play out.";

function machineReport(machine, tierId, bet) {
  const odds = machineOdds(machine, tierId, bet);
  const rows = TIER_ORDER.map((id) => {
    const at = machineOdds(machine, id);
    return { bet: getTier(id).name, pays: bestPay(at), chance: at.hit, edge: 1 - at.rtp, sd: at.sd, note: `at ${chips(at.stake)} a spin` };
  });
  const thin = odds.jackpot && !odds.jackpot.plays;
  return {
    title: `${machine.name}: what it pays back`,
    lead: `At ${chips(odds.stake)} a spin this machine returns ${(odds.rtp * 100).toFixed(1)}% of what is played, and pays something on ${(odds.hit * 100).toFixed(1)}% of spins.`
      + (thin ? ` Bets under ${chips(odds.qualifying)} feed the jackpot without a chance to win it, so they return less.` : ""),
    rows,
    method: `${METHOD} Chance is any pay at all, including a bet handed back.`,
  };
}

/** @param {{ machineId?: string, tierId?: string, bet?: number }} params one machine, or the whole floor */
export function report({ machineId = null, tierId = "standard", bet = null } = {}) {
  const machine = machineById(machineId);
  if (machine) return machineReport(machine, tierId, bet);
  const rows = MACHINES.map((m) => {
    const odds = machineOdds(m, tierId);
    return { bet: m.name, pays: bestPay(odds), chance: odds.hit, edge: 1 - odds.rtp, sd: odds.sd, note: m.feature?.name ?? (m.progressive ? "Progressive" : null) };
  }).sort((a, b) => a.edge - b.edge);
  return {
    title: "Slot machines",
    lead: "Real slot machines never print their odds. These do. A bigger denomination returns more: about 89% on the penny floor, 97% in the No Limit room.",
    rows,
    method: `${METHOD} Shown at ${getTier(tierId).name} stakes, betting enough to play for the jackpot.`,
  };
}

export function sampler({ machineId = "fortune", tierId = "standard" } = {}) {
  const machine = machineById(machineId) ?? MACHINES[0];
  const odds = machineOdds(machine, tierId);
  const m = machineForTier(machine, tierId);
  return {
    bet: machine.name,
    edge: 1 - odds.rtp,
    sd: odds.sd,
    draw(random) {
      const int = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
      const reels = spinReels(m, int);
      if (isFeatureLine(reels, m)) return rollFeature(m, int).multiple - 1;
      return (lineHit(reels, m)?.pays ?? 0) - 1;
    },
  };
}
