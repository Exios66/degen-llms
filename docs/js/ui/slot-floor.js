/** The slot floor: an aisle of cabinets you can sort by stake, family and jackpot. */
import { hasArcadeSlotVoucher } from "../arcade/state.js";
import { fmtChips } from "../core.js";
import { machineOdds } from "../odds/slots.js";
import { SALON_STAKE_TIER_ORDER, isSalonOnlySlot, isSalonVenue } from "../salon-exclusives.js";
import { getSetting, onSettingChange } from "../settings.js";
import { MACHINES, poolBalance } from "../slots.js";
import { SLOT_CATEGORIES } from "../slots-ui.js";
import { STAKE_TIERS, TIER_ORDER, effectiveSlotStakes } from "../stakes.js";
import { filterMachinesForDestination, getActivityBranding, getCurrentDestination } from "../strip-destinations.js";
import { sfx } from "../sound.js";
import { el } from "./shell.js";
import { cabinetOf, cabinetStyle, machineSymbolSrc, topper } from "./slot-cabinets.js";
import { percent, volatility } from "./slot-dialogs.js";
import { betRange, sitDown, slotTier } from "./slot-play.js";
import { brokeNote } from "./wheel-dice-kit.js";

const SHORT = { penny: "Penny", standard: "Standard", high_limit: "High limit", "401k_contribution": "401(k)", no_limit: "No limit" };

/**
 * How wide each family's cards stand, in twelfths of the aisle, so that every
 * row is filled from wall to wall: small neighbours share a row, and a family
 * too long for one row is split as evenly as it goes.
 */
export function planAisles(sizes, cols) {
  const plan = [];
  for (let i = 0; i < sizes.length;) {
    let last = i;
    let sum = sizes[i];
    while (last + 1 < sizes.length && sum + sizes[last + 1] <= cols) sum += sizes[last += 1];
    if (sum <= cols) {
      const span = sum === 1 && cols > 2 ? 6 : 12 / sum;
      for (; i <= last; i += 1) plan.push(Array(sizes[i]).fill(span));
      continue;
    }
    const rows = Math.ceil(sum / cols);
    const spans = Array.from({ length: rows }, (_, row) => Math.floor(sum / rows) + (row < sum % rows ? 1 : 0)).flatMap((n) => Array(n).fill(12 / n));
    plan.push(spans);
    i += 1;
  }
  return plan;
}

/** Machines standing on this floor: the salon's own, or everything this casino has. */
function machinesHere(session, runtime) {
  if (isSalonVenue(runtime) || runtime.slots?.salonOnly) {
    return MACHINES.filter((m) => isSalonOnlySlot(m) || cabinetOf(m).family === "High Limit");
  }
  return filterMachinesForDestination(session, MACHINES.filter((m) => !m.salonOnly));
}

const cents = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function machineCard(session, machine, tier, onSelect, { span, wide }) {
  const cabinet = cabinetOf(machine);
  const { minBet } = effectiveSlotStakes(machine, tier, session.wallet.balance);
  const short = session.wallet.balance < minBet && !hasArcadeSlotVoucher(session);
  const odds = getSetting("odds") ? machineOdds(machine, tier.id) : null;
  const pool = machine.progressive ? cents(poolBalance(session, machine.progressivePoolId, machine.progressiveSeed)) : null;
  const facts = [betRange(machine, tier), odds ? `${percent(odds.rtp)} back` : null, odds ? `${volatility(odds.sd)} swings` : null].filter(Boolean);
  const symbols = machine.symbols.slice(0, 3).map((s) => el("img", { src: machineSymbolSrc(machine, s.name), alt: "", loading: "lazy" }));
  return el("button", {
    type: "button", className: `slot-machine-card slotcab--${cabinet.trim}${wide ? " is-wide" : ""}`, style: `${cabinetStyle(machine)};--span:${span}`, disabled: short,
    "aria-label": [machine.name, cabinet.badge, machine.tagline, ...facts, pool ? `jackpot ${pool}` : null, short ? `needs ${fmtChips(minBet)}` : null].filter(Boolean).join(", "),
    onclick: onSelect,
  }, [
    topper(machine),
    pool ? el("span", { className: "slotpot slotpot--card" }, [el("i", { textContent: "Jackpot" }), el("b", { textContent: pool })]) : null,
    el("span", { className: "cardglass" }, symbols),
    el("span", { className: "cardplate" }, [
      el("span", { className: "cardplate__badge", textContent: short ? `Needs ${fmtChips(minBet)}` : cabinet.badge }),
      el("span", { className: "cardplate__line", textContent: machine.tagline }),
      el("span", { className: "cardplate__facts" }, facts.map((text) => el("span", { textContent: text }))),
    ]),
  ]);
}

export function buildSlotFloor(ctx) {
  const { session, runtime } = ctx;
  const { balance } = session.wallet;
  const voucher = hasArcadeSlotVoucher(session);
  const canPlay = (id) => voucher || balance >= STAKE_TIERS[id].minBet;
  const salon = isSalonVenue(runtime) || Boolean(runtime.slots.salonOnly);
  const here = machinesHere(session, runtime);
  const families = SLOT_CATEGORIES.filter((c) => here.some((m) => cabinetOf(m).family === c.id));
  const view = (runtime.slots.floor ??= { family: "all", jackpots: false, bonus: false });
  if (view.family !== "all" && !families.some((c) => c.id === view.family)) view.family = "all";
  const tiers = salon ? SALON_STAKE_TIER_ORDER : TIER_ORDER;
  if (!canPlay(slotTier(runtime).id)) runtime.stakeTier = runtime.slots.tier = STAKE_TIERS[tiers.findLast(canPlay) ?? tiers[0]];
  const brand = getActivityBranding(session, "slots", "The slot floor");
  const aisle = el("div", { className: "slotaisles" });
  const count = el("p", { className: "slotfilters__count", role: "status" });
  const columnsFor = (width) => (width >= 1060 ? 4 : width >= 780 ? 3 : 2);
  let cols = columnsFor(window.innerWidth);

  const sit = (machine) => { sitDown(runtime, machine); sfx("chips"); ctx.pushView("slots-play"); };

  function draw() {
    const tier = slotTier(runtime);
    const shown = here.filter((m) => (view.family === "all" || cabinetOf(m).family === view.family) && (!view.jackpots || m.progressive) && (!view.bonus || m.feature));
    count.textContent = `${shown.length || "No"} ${shown.length === 1 ? "machine" : "machines"}`;
    if (!shown.length) {
      aisle.replaceChildren(el("div", { className: "slotfloor__none" }, [
        el("p", { textContent: "No machine here fits all of those." }),
        el("button", { type: "button", className: "btn", textContent: "Show every machine", onclick: () => { Object.assign(view, { family: "all", jackpots: false, bonus: false }); sfx("click"); ctx.render(); } }),
      ]));
      return;
    }
    const groups = salon ? [{ machines: shown }] : families.map(({ id, label }) => ({ label, machines: shown.filter((m) => cabinetOf(m).family === id) })).filter((g) => g.machines.length);
    const plan = planAisles(groups.map((g) => g.machines.length), cols);
    aisle.replaceChildren(...groups.map(({ label, machines }, at) => {
      const spans = plan[at];
      const width = Math.min(12, spans.reduce((sum, span) => sum + span, 0));
      return el("section", { className: "slotaisle", style: `--span:${width}` }, [
        label ? el("h2", { textContent: label }) : null,
        el("div", { className: "slotaisle__row" }, machines.map((m, i) => machineCard(session, m, tier, () => sit(m), { span: spans[i], wide: spans[i] > 12 / cols && spans[i] >= 6 }))),
      ]);
    }));
  }

  new ResizeObserver(([{ contentRect }]) => {
    const next = columnsFor(contentRect.width);
    if (!contentRect.width || next === cols) return;
    cols = next;
    draw();
  }).observe(aisle);

  const tabs = (label, options, chosen, pick) => {
    const group = el("div", { className: "tabs slotfilters__tabs", role: "tablist", "aria-label": label });
    for (const { id, text, disabled = false } of options) {
      group.appendChild(el("button", {
        type: "button", role: "tab", "aria-selected": String(id === chosen), disabled, textContent: text,
        onclick: (e) => {
          for (const tab of group.children) tab.setAttribute("aria-selected", String(tab === e.currentTarget));
          sfx("click");
          pick(id);
          draw();
        },
      }));
    }
    return group;
  };
  const toggle = (label, key) => el("button", {
    type: "button", className: "btn small slotfilters__toggle", textContent: label, "aria-pressed": String(view[key]),
    onclick: (e) => { view[key] = !view[key]; e.currentTarget.setAttribute("aria-pressed", String(view[key])); sfx("click"); draw(); },
  });
  // The casino asks for a stake first; in the walk that question was answered before this screen opened.
  const fromStakes = ctx.viewStack?.at(-2)?.name === "stake-tier";
  const stakes = tiers.map((id) => ({ id, text: SHORT[id], disabled: !canPlay(id) }));
  const aisles = [{ id: "all", text: "All" }, ...families.map((c) => ({ id: c.id, text: c.label }))];

  const root = el("div", { className: "slotfloor" }, [
    el("header", { className: "slotfloor__head" }, [
      el("div", {}, [
        el("h1", { textContent: salon ? "Salon slots" : brand.name }),
        el("p", { className: "dim", textContent: salon ? "Four cabinets, no crowd. Salon limits apply." : `Pick a stake, then a machine. The higher the stake, the more a machine pays back. You are at ${getCurrentDestination(session).name}.` }),
      ]),
      el("button", { type: "button", className: "menu-btn back slotleave", onclick: () => ctx.goBack() }, [el("span", { className: "num", textContent: "0" }), salon ? "Back to the salon" : fromStakes ? "Back to the stakes" : "Back to the floor"]),
    ]),
    el("div", { className: "slotfilters" }, [
      tabs("Stake", stakes, slotTier(runtime).id, (id) => { runtime.stakeTier = runtime.slots.tier = STAKE_TIERS[id]; }),
      !salon && families.length > 1 ? tabs("Family", aisles, view.family, (id) => { view.family = id; }) : null,
      el("div", { className: "slotfilters__more" }, [toggle("Jackpots", "jackpots"), here.some((m) => m.feature) ? toggle("Bonus rounds", "bonus") : null, count]),
    ]),
    tiers.some(canPlay) ? null : brokeNote(ctx, STAKE_TIERS[tiers[0]].minBet),
    aisle,
  ]);
  draw();
  root.dispose = onSettingChange((key) => { if (key === "odds") draw(); });
  return root;
}
