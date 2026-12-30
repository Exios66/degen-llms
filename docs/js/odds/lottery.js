/** Lottery odds, counted exactly from the prize tables the counter pays on. */
import {
  JACKPOT, MEGA_BALLS, MEGA_BALL_MAX, MEGA_POWERBALL_MAX, PRINT_RUN, SCRATCH_PRIZES, TICKET_TYPES, boxWays, digitPays, megaPrize,
} from "../lottery.js";

const chips = (n) => `$${n.toLocaleString("en-US")}`;
const choose = (n, k) => Array.from({ length: k }, (_, i) => (n - i) / (i + 1)).reduce((a, b) => a * b, 1);

/** Chance of matching exactly `matched` lucky numbers, with or without the Megaball. */
export function megaChance(matched, megaHit) {
  const lucky = (choose(MEGA_BALLS, matched) * choose(MEGA_BALL_MAX - MEGA_BALLS, MEGA_BALLS - matched)) / choose(MEGA_BALL_MAX, MEGA_BALLS);
  return lucky * (megaHit ? 1 / MEGA_POWERBALL_MAX : 1 - 1 / MEGA_POWERBALL_MAX);
}

/** Every way a ticket can pay: [{ label, prize, chance }] for a ticket at `price`. */
export function prizeTable(ticketId, { price = TICKET_TYPES[ticketId].price, jackpot = JACKPOT.start, digits = null, play = "straight" } = {}) {
  const ticket = TICKET_TYPES[ticketId];
  if (ticket.kind === "scratch") {
    return SCRATCH_PRIZES[ticketId].map(([count, multiple]) => ({ label: chips(multiple * price), prize: multiple * price, chance: count / PRINT_RUN, count }));
  }
  if (ticket.kind === "mega") {
    const rows = [];
    for (let matched = MEGA_BALLS; matched >= 0; matched -= 1) {
      for (const hit of [true, false]) {
        const prize = megaPrize(ticketId, price, matched, hit, jackpot);
        const label = matched === 0 ? "Megaball only" : `${matched} number${matched > 1 ? "s" : ""}${hit ? " and Megaball" : ""}`;
        if (prize) rows.push({ label, prize, chance: megaChance(matched, hit) });
      }
    }
    return rows;
  }
  const picked = digits?.length === ticket.digits ? digits : Array.from({ length: ticket.digits }, (_, i) => i);
  const pays = digitPays(picked, play);
  const all = 10 ** ticket.digits;
  const ways = boxWays(picked);
  if (play === "box" && ways > 1) return [{ label: "Any order", prize: pays.box * price, chance: ways / all }];
  return [
    { label: "Exact order", prize: pays.straight * price, chance: 1 / all },
    ...(pays.box ? [{ label: "Any other order", prize: pays.box * price, chance: (ways - 1) / all }] : []),
  ];
}

/** Return, hit rate and spread of a ticket per chip spent. */
export function ticketFigures(ticketId, options = {}) {
  const price = options.price ?? TICKET_TYPES[ticketId].price;
  const rows = prizeTable(ticketId, { ...options, price });
  const mean = rows.reduce((sum, r) => sum + (r.chance * r.prize) / price, 0);
  const square = rows.reduce((sum, r) => sum + r.chance * (r.prize / price) ** 2, 0);
  return { rtp: mean, hit: rows.reduce((sum, r) => sum + r.chance, 0), sd: Math.sqrt(square - mean ** 2), top: rows[0].prize };
}

export function report({ jackpot = JACKPOT.start } = {}) {
  const row = (ticketId, bet, options = {}, note = undefined) => {
    const { rtp, hit, sd, top } = ticketFigures(ticketId, { ...options, jackpot });
    return { bet, pays: `Up to ${chips(top)}`, chance: hit, edge: 1 - rtp, sd, note };
  };
  const atCap = ticketFigures("mega", { jackpot: JACKPOT.cap }).rtp;
  return {
    title: "Lottery odds",
    lead: "Lottery tickets are the worst bet in the building and the only one that can pay hundreds of millions. Expect back 60 to 75 cents on the dollar, most of it in rare prizes.",
    rows: [
      row("pick3", "Pick 3, straight", { play: "straight" }),
      row("pick3", "Pick 3, box", { play: "box" }, "Three different digits"),
      row("pick3", "Pick 3, straight and box", { play: "split" }, "Three different digits"),
      row("pick4", "Pick 4, straight", { play: "straight" }),
      row("pick4", "Pick 4, box", { play: "box" }, "Four different digits"),
      row("mega", "Mega", {}, `Chance of any prize. At the ${chips(JACKPOT.cap)} cap the edge falls to ${((1 - atCap) * 100).toFixed(1)}%`),
      ...["scratch_gold", "scratch_wild", "scratch_platinum", "scratch_diamond"].map((id) => row(id, `${TICKET_TYPES[id].name} scratch ticket`)),
    ],
    method: "Counted exactly from the prize tables and the number of possible draws. A higher stake tier makes the ticket and its prizes bigger together, so the return stays the same.",
  };
}

export function sampler({ ticketId = "scratch_gold" } = {}) {
  const { price, name } = TICKET_TYPES[ticketId];
  const rows = prizeTable(ticketId, { price });
  const { rtp, sd } = ticketFigures(ticketId);
  return {
    bet: `${name} scratch ticket`, edge: 1 - rtp, sd,
    draw: (random) => {
      let roll = random();
      const hit = rows.find((r) => (roll -= r.chance) < 0);
      return (hit?.prize ?? 0) / price - 1;
    },
  };
}
