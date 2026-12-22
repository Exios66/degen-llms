/** The racetrack, the show arena and the stables, shared by the casino and the 3D walk. */
import {
  dressageMarket, DRESSAGE_BETS, generateDressage, generateJumper, jumperMarket, JUMPER_BETS, JUMP_OFF_FENCES, MOVEMENTS,
  settleDressageTicket, settleJumperTicket, simulateDressage, simulateJumper,
} from "../equestrian.js";
import { createArenaView, numberBadge } from "../horse-arena-view.js";
import { createRaceView, saddlecloth } from "../horse-race-track.js";
import { generateRace, getHorseNamePool, parseHorseNamesCSV, raceMarket, RACE_BETS, setCustomHorseNames, settleTicket, simulateRace, STYLES } from "../horse_racing.js";
import { trackOdds } from "../racing-tote.js";
import { recordStart } from "../stables.js";
import { getActivityBranding } from "../strip-destinations.js";
import { openBook } from "./racing-book.js";
import { stableScreen } from "./stable-yard.js";

const FEWEST_NAMES = 8;
const clockText = (seconds) => `${seconds.toFixed(2)} s`;
const faultText = (n) => (n === 0 ? "Clear" : `${n} fault${n === 1 ? "" : "s"}`);

export function buildRacingRenderers(ctx) {
  const { el, pushView, goBack, showStatus, persist, runtime } = ctx;
  const brand = (id, fallback) => getActivityBranding(ctx.session, id, fallback).name;
  const go = (label, view) => el("button", { type: "button", className: "btn small", textContent: label, onclick: () => pushView(view) });

  const racing = () => ({
    activityId: "horse_racing", bucket: "horseRacing", view: "horse-racing",
    title: brand("horse_racing", "Horse Racing"), unit: "race",
    bets: RACE_BETS, runLabel: "Run the race", watchLabel: "Just watch", nextLabel: "Next race",
    hint: "Tap a price to put your chip on that horse. Exacta, quinella and trifecta name more than one.",
    extra: () => el("div", { className: "book-links" }, [go("The stables", "horse-stables"), go("Horse names", "horse-racing-names")]),
    createView: createRaceView,
    generate: generateRace, market: raceMarket, simulate: simulateRace, settle: settleTicket,
    onSettled: (session, card) => card.entries.forEach((h) => { if (h.residentId) recordStart(session, h.residentId, card.results.indexOf(h.number) + 1); }),
    order: (card) => card.results,
    nameOf: (horse) => horse.name,
    badge: (horse) => saddlecloth(horse.number),
    subtitle: (horse) => `${horse.jockey}, ${STYLES[horse.style].toLowerCase()}`,
    facts: (horse) => [
      ["Form", horse.form.join(" "), "Last five finishes, latest first"],
      ["Weight", `${horse.weight} lb`, "Weight carried"],
      ["Rider wins", `${horse.jockeyWins}%`, `${horse.jockey} wins ${horse.jockeyWins} races in a hundred`],
      ["Morning line", horse.morningLine, "What the track handicapper expected the odds to be"],
    ],
    cardTitle: (card) => card.track,
    cardNote: (card) => `${card.distance} furlongs on a ${card.going} track. ${card.entries.length} runners, $${card.pool.toLocaleString("en-US")} in the pools.`,
    standingsTitle: "Finish order",
    standings: (card) => card.results.map((number) => {
      const entry = card.entries[number - 1];
      return { entry, detail: entry.jockey, score: trackOdds(raceMarket(card).price("win", [number])) };
    }),
  });

  const dressage = () => ({
    activityId: "dressage", bucket: "dressage", view: "dressage",
    title: brand("dressage", "Dressage"), unit: "class",
    bets: DRESSAGE_BETS, runLabel: "Ride the class", watchLabel: "Just watch", nextLabel: "Next class",
    hint: "Seven movements, five judges, highest percentage wins. Tap a price to back a pair.",
    createView: () => createArenaView("dressage"),
    generate: generateDressage, market: dressageMarket, simulate: simulateDressage, settle: settleDressageTicket,
    order: (card) => card.results,
    nameOf: (entry) => entry.horse,
    badge: (entry) => numberBadge(entry.number),
    subtitle: (entry) => entry.rider,
    facts: (entry) => [
      ["Last three", entry.last.map((v) => v.toFixed(1)).join("  "), "Percentages in the last three tests, latest first"],
      ["Shines at", MOVEMENTS[entry.best].name],
      ["Struggles with", MOVEMENTS[entry.worst].name],
    ],
    cardTitle: (card) => card.level,
    cardNote: (card) => `${card.arena}. ${card.entries.length} pairs, one test each.`,
    standingsTitle: "Final standings",
    standings: (card) => card.results.map((number) => {
      const entry = card.entries[number - 1];
      return { entry, detail: entry.rider, score: `${card.scores[number].percent.toFixed(3)}%` };
    }),
  });

  const jumping = () => ({
    activityId: "jumper", bucket: "jumper", view: "jumper",
    title: brand("jumper", "Show Jumping"), unit: "class",
    bets: JUMPER_BETS, runLabel: "Ride the class", watchLabel: "Just watch", nextLabel: "Next class",
    hint: "Four faults for a rail or a stop, one for each second over time. Clear rounds jump off against the clock.",
    createView: () => createArenaView("jumping"),
    generate: generateJumper, market: jumperMarket, simulate: simulateJumper, settle: settleJumperTicket,
    order: (card) => card.results.map((r) => r.entryNumber),
    nameOf: (entry) => entry.horse,
    badge: (entry) => numberBadge(entry.number),
    subtitle: (entry) => entry.rider,
    facts: (entry) => [
      ["Last five", entry.last.join(" "), "Faults in the last five first rounds, latest first"],
      ["Usual round", `${Math.round(entry.pace / 20)} s`, "Typical first round. The time allowed is 72 seconds"],
      ["Jump-off", `${Math.round(entry.jumpOffPace / 20)} s`, `Typical time over the ${JUMP_OFF_FENCES.length} jump-off fences`],
    ],
    cardTitle: (card) => card.course,
    cardNote: (card) => `${card.fenceCount} fences, ${card.timeAllowed} seconds allowed. ${card.entries.length} pairs.`,
    standingsTitle: "Final standings",
    standings: (card) => card.results.map((round) => {
      const entry = card.entries[round.entryNumber - 1];
      const second = round.jumpOff ? `, then ${faultText(round.jumpOff.faults).toLowerCase()} in ${clockText(round.jumpOff.timeSeconds)}` : "";
      return { entry, detail: `${entry.rider}. ${clockText(round.timeSeconds)}${second}`, score: faultText(round.faults) };
    }),
    extraPayoffs: (card, market) => card.results.filter((r) => r.faults === 0).map((r) => [`Clear round ${r.entryNumber}`, market.price("clear", [r.entryNumber])]),
  });

  function namesScreen() {
    const { session } = ctx;
    const custom = session.horseRacingCustomNames;
    const pool = getHorseNamePool(session);
    const status = el("p", { role: "status", className: "roster__status" });
    const box = el("textarea", { id: "roster-names", className: "roster__names", rows: "9", spellcheck: "false", placeholder: "Sugar Cube\nStarlight Trot\nMarshmallow Mane" });
    if (custom) box.value = custom.join("\n");
    const count = () => {
      const n = parseHorseNamesCSV(box.value).length;
      status.classList.remove("is-refused");
      status.textContent = box.value.trim() ? `${n} name${n === 1 ? "" : "s"} ready.` : "";
    };
    box.oninput = count;
    const file = el("input", { type: "file", id: "roster-file", accept: ".csv,.txt,text/csv,text/plain" });
    file.onchange = async () => {
      if (!file.files?.[0]) return;
      box.value = await file.files[0].text();
      count();
    };
    const save = (names, message) => {
      setCustomHorseNames(session, names);
      if (runtime.horseRacing) Object.assign(runtime.horseRacing, { card: null, slip: [], phase: "bet", settled: [] });
      persist();
      showStatus(message, "success");
      goBack();
    };
    return el("div", { className: "panel roster" }, [
      el("h1", { textContent: "Horse names" }),
      el("p", { className: "dim", textContent: `Bring your own names for the visiting runners, one to a line. ${custom ? `${pool.length} of yours are running now.` : `${pool.length} house names are running now, along with the horses from our own stables.`}` }),
      el("ul", { className: "roster__sample", "aria-label": "Names in use" }, [...pool.slice(0, 10).map((name) => el("li", { textContent: name })), pool.length > 10 ? el("li", { className: "dim", textContent: `and ${pool.length - 10} more` }) : null]),
      el("label", { for: "roster-names", textContent: "Your names" }),
      box,
      el("label", { for: "roster-file", className: "roster__file" }, ["Or read them from a text or CSV file", file]),
      status,
      el("div", { className: "action-bar" }, [
        el("button", {
          type: "button", className: "btn primary", textContent: "Use these names",
          onclick: () => {
            const names = parseHorseNamesCSV(box.value);
            if (names.length >= FEWEST_NAMES) { save(names, `${names.length} names entered. They run from the next card.`); return; }
            status.textContent = `A full field needs at least ${FEWEST_NAMES} different names. You have ${names.length}.`;
            status.classList.add("is-refused");
            box.focus();
          },
        }),
        custom ? el("button", { type: "button", className: "btn", textContent: "Go back to the house names", onclick: () => save(null, "The house names are back.") }) : null,
        el("button", { type: "button", className: "menu-btn back wd-leave", innerHTML: '<span class="num">0)</span> Back', onclick: () => goBack() }),
      ]),
    ]);
  }

  const stables = (mode) => () => stableScreen(ctx, mode);
  return {
    "horse-racing": () => openBook(ctx, racing()),
    "horse-racing-names": namesScreen,
    "horse-stables": stables("yard"),
    "horse-stables-pasture": stables("pasture"),
    "horse-stables-stalls": stables("stalls"),
    dressage: () => openBook(ctx, dressage()),
    jumper: () => openBook(ctx, jumping()),
  };
}
