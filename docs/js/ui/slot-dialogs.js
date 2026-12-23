/** The sheets a slot machine opens: its paytable with the real odds, and auto-spin. */
import { fmtChips, signedChips } from "../core.js";
import { machineOdds } from "../odds/slots.js";
import { getSetting } from "../settings.js";
import { paytableEntries } from "../slots-ui.js";
import { openModal } from "./dialogs.js";
import { featureRules } from "./slot-features.js";
import { cabinetStyle, machineSymbolSrc } from "./slot-cabinets.js";
import { el } from "./shell.js";

export const percent = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`;
export const oneIn = (chance) => `1 in ${Math.round(1 / chance).toLocaleString("en-US")}`;

/** Slot volatility in plain words, from the standard deviation of one bet. */
export function volatility(sd) {
  return sd < 7 ? "Gentle" : sd < 10 ? "Medium" : sd < 16 ? "High" : "Very high";
}

export function symbolRow(machine, entry) {
  return el("span", { className: "payline", "aria-hidden": "true" }, entry.symbols.map((name) => (name === "blank" ? el("i") : el("img", { src: machineSymbolSrc(machine, name), alt: "" }))));
}

/** What a paytable line pays right now, in words. */
export function linePays(entry, { bet, pool, qualifying }) {
  if (entry.kind === "jackpot") return { main: fmtChips(pool), sub: `bets of ${fmtChips(qualifying)} or more` };
  if (entry.kind === "feature") return { main: entry.feature, sub: "bonus round" };
  return { main: fmtChips(entry.pays * bet), sub: `${entry.pays.toLocaleString("en-US")}x${entry.kind === "belowJackpot" ? ", smaller bets" : ""}` };
}

const fact = (label, value, note = "") => el("div", { className: "slotfact" }, [el("span", { textContent: label }), el("b", { textContent: value }), note ? el("small", { textContent: note }) : null]);

function featureNote(machine, odds) {
  const { mean, chance, top } = odds.feature;
  const numbers = getSetting("odds") ? ` It comes round about ${oneIn(chance)} spins, pays ${mean.toFixed(1)}x your bet on average and ${top.toLocaleString("en-US")}x at most.` : "";
  const extra = { freeGames: " Gold coins do not start more games.", pick: " The prizes are shuffled before you choose.", wheel: " All 24 segments are the same size.", holdSpin: "" }[machine.feature.kind];
  return el("section", { className: "paysheet__note" }, [
    el("img", { src: machineSymbolSrc(machine, machine.feature.key.split("|")[0]), alt: "" }),
    el("div", {}, [el("h3", { textContent: machine.feature.name }), el("p", { textContent: featureRules(machine) + extra + numbers })]),
  ]);
}

export function openPaytable({ machine, tier, bet, pool, slots }) {
  const odds = machineOdds(machine, tier.id, bet);
  const showOdds = getSetting("odds");
  const { stops } = odds;
  const chanceOf = (entry) => (entry.kind === "feature" ? odds.feature.chance : entry.kind === "jackpot" ? odds.jackpot.chance : odds.rows.get(entry.key));
  const rows = paytableEntries(machine).map((entry) => {
    const pays = linePays(entry, { bet, pool, qualifying: odds.qualifying });
    return el("tr", { className: `is-${entry.kind}` }, [
      el("th", { scope: "row" }, [symbolRow(machine, entry), el("span", { textContent: entry.label })]),
      el("td", {}, [el("b", { textContent: pays.main }), el("small", { textContent: pays.sub })]),
      showOdds ? el("td", { className: "paysheet__chance", textContent: chanceOf(entry) ? oneIn(chanceOf(entry)) : "never" }) : null,
    ]);
  });
  const jackpotNote = machine.progressive ? el("p", { className: "dim" }, [
    `The jackpot starts at ${fmtChips(machine.progressiveSeed)} and grows by ${percent(machine.progressiveContributionRate)} of every bet. `
    + (bet >= odds.qualifying ? `Your ${fmtChips(bet)} bet plays for it.` : `Your ${fmtChips(bet)} bet feeds it but cannot win it: that takes ${fmtChips(odds.qualifying)}.`),
  ]) : null;
  const facts = showOdds ? el("div", { className: "slotfacts" }, [
    fact("Pays back", percent(odds.rtp), `at ${fmtChips(bet)} a spin`),
    fact("Any pay", percent(odds.hit), "of spins"),
    fact("More than your bet", percent(odds.beatsBet), "of spins"),
    fact("Swings", volatility(odds.sd), `give or take ${odds.sd.toFixed(1)} bets`),
  ]) : null;
  const session = slots.spins ? el("p", { className: "dim", textContent: `You: ${signedChips(slots.sessionNet)} over ${slots.spins.toLocaleString("en-US")} ${slots.spins === 1 ? "spin" : "spins"} on this machine.` }) : null;
  const tierNote = showOdds ? el("p", { className: "dim", textContent: `Each reel has ${stops} stops at ${tier.name} stakes. Higher stakes have fewer blanks, so they pay back more. The pays never change. Every figure here is counted from the reels themselves.` }) : null;
  return openModal({
    title: machine.name, wide: true, className: "paysheet",
    body: [facts, machine.feature ? featureNote(machine, odds) : null, el("table", { className: "paysheet__table", style: cabinetStyle(machine) }, [
      el("thead", {}, [el("tr", {}, [el("th", { textContent: "On the line" }), el("th", { textContent: `Pays at ${fmtChips(bet)}` }), showOdds ? el("th", { textContent: "Chance" }) : null])]),
      el("tbody", {}, rows),
    ]), jackpotNote, tierNote, session].filter(Boolean),
  });
}

/** A row of choices where exactly one is on. */
function choices(label, options, chosen) {
  const group = el("fieldset", { className: "autoset__row" }, [el("legend", { textContent: label })]);
  group.value = chosen;
  for (const [value, text] of options) {
    const button = el("button", {
      type: "button", className: "btn small", textContent: text, "aria-pressed": String(value === chosen),
      onclick: () => {
        group.value = value;
        for (const other of group.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === button));
      },
    });
    group.appendChild(button);
  }
  return group;
}

/** Ask how auto-spin should run, then hand the plan to `onStart`. */
export function openAutoSpin({ machine, bet, balance, onStart }) {
  const spins = choices("How many spins", [[10, "10"], [25, "25"], [50, "50"], [100, "100"]], 25);
  const lossSteps = [10, 25, 50].filter((n) => n * bet < balance);
  const loss = choices("Stop if I am down", [...lossSteps.map((n) => [n * bet, fmtChips(n * bet)]), [Infinity, "No limit"]], lossSteps[1] ? lossSteps[1] * bet : lossSteps[0] ? lossSteps[0] * bet : Infinity);
  const win = choices("Stop on a win of", [[10, `${fmtChips(10 * bet)} or more`], [50, `${fmtChips(50 * bet)} or more`], [Infinity, "Keep going"]], 50);
  const feature = machine.feature ? choices(`When ${machine.feature.name} starts`, [[true, "Stop and let me play it"], [false, "Play it for me"]], true) : null;
  const dialog = openModal({
    title: "Auto-spin",
    body: [el("p", { className: "dim", textContent: `Spins at ${fmtChips(bet)} each. Press Stop at any time. A jackpot always stops it.` }), spins, loss, win, feature].filter(Boolean),
    actions: [
      el("button", { type: "button", className: "btn", textContent: "Cancel", onclick: () => dialog.close() }),
      el("button", {
        type: "button", className: "btn primary", textContent: "Start",
        onclick: () => { dialog.close(); onStart({ left: spins.value, lossLimit: loss.value, winStop: win.value, stopOnFeature: feature?.value ?? false }); },
      }),
    ],
  });
  dialog.node.querySelector(".modal__foot .primary").focus();
}
