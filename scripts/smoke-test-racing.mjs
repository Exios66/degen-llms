#!/usr/bin/env node
/** The race you watch must be the race that was settled, and the stables must keep their records. */
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { PlayerSession } = await import("../docs/js/core.js");
const { buildRacePlan, RACE_LENGTH } = await import("../docs/js/race-plan.js");
const { generateRace, raceMarket, settleTicket, simulateRace } = await import("../docs/js/horse_racing.js");
const { dressageClips, dressageStandings, jumpingClips, jumpingStandings } = await import("../docs/js/arena-plan.js");
const { generateDressage, generateJumper, simulateDressage, simulateJumper } = await import("../docs/js/equestrian.js");
const { cleanHorseName, getResident, giveTreat, isGroomed, recordGroom, recordStart, renameResident, RESIDENTS } = await import("../docs/js/stables.js");
const { teardownHostedView } = await import("../docs/js/activity-teardown.js");

let failures = 0;
const check = (ok, message) => { if (!ok) failures += 1; console.log(`${ok ? "ok" : "FAIL"} ${message}`); };
const same = (a, b) => a.join() === b.join();

const seen = { photo: 0, wrongOrder: 0, changes: 0, overlap: 0, backwards: 0, unfinished: 0, badCall: 0 };
const RACES = 150;
for (let i = 0; i < RACES; i++) {
  const card = generateRace(null);
  const order = simulateRace(card);
  const plan = buildRacePlan({ horses: card.entries, order, seed: `test-${i}` });
  if (!same(plan.standings(plan.duration), order)) seen.wrongOrder += 1;
  if (plan.photo) seen.photo += 1;
  if (plan.standings(plan.winTime * 0.9)[0] !== order[0]) seen.changes += 1;
  if (plan.finishTimes.some((t) => t > plan.duration)) seen.unfinished += 1;
  let last = card.entries.map(() => 0);
  for (let t = 0; t <= plan.duration; t += 0.25) {
    const now = plan.at(t);
    if (now.some((h, k) => h.s < last[k] - 0.05)) seen.backwards += 1;
    last = now.map((h) => h.s);
    now.forEach((a, x) => now.slice(x + 1).forEach((b) => { if (Math.abs(a.s - b.s) < 1.6 && Math.abs(a.lane - b.lane) < 0.45) seen.overlap += 1; }));
  }
  if (plan.calls.some((c) => !c.text || /undefined|NaN/.test(c.text) || !(c.t >= 0 && c.t <= plan.duration))) seen.badCall += 1;
}
check(RACE_LENGTH > 0 && seen.wrongOrder === 0, "every race is run to the order that was drawn");
check(seen.unfinished === 0 && seen.backwards === 0, "every horse gets home and none runs backwards");
check(seen.overlap === 0, "no two horses run through each other");
check(seen.changes > RACES * 0.35, `the lead changes in the last furlong of ${seen.changes} races in ${RACES}`);
check(seen.photo > 5, `${seen.photo} races in ${RACES} go to a photo`);
check(seen.badCall === 0, "every line of the call is complete");

for (let i = 0; i < 60; i++) {
  const dressage = generateDressage();
  simulateDressage(dressage);
  const clips = dressageClips(dressage, new Set([dressage.entries[0].number]));
  const everyone = new Set(dressage.entries.map((e) => e.number));
  const closing = clips.filter((c) => c.final);
  if (!same(dressageStandings(dressage, everyone), dressage.results) || closing.some((c) => Math.abs(c.percent - c.total) > 1e-6) || closing.length !== everyone.size) { check(false, "dressage clips end on the settled score"); break; }
  const jumping = generateJumper();
  simulateJumper(jumping);
  const rounds = new Map(jumping.results.map((r) => [r.entryNumber, r]));
  const jumps = jumpingClips(jumping, new Set());
  const wrong = jumps.filter((c) => c.final).some((c) => { const r = rounds.get(c.entry.number); return c.faults !== (c.round === 2 ? r.jumpOff.faults : r.faults); });
  const riders = new Set(jumping.entries.map((e) => e.number));
  if (wrong || !same(jumpingStandings(jumping, riders, new Set(jumping.results.filter((r) => r.jumpOff).map((r) => r.entryNumber))), jumping.results.map((r) => r.entryNumber))) { check(false, "jumping clips end on the settled result"); break; }
  if (i === 59) check(true, "dressage and jumping clips end on the settled results");
}

const session = new PlayerSession({ playerName: "Trainer" });
session.wallet.balance = 1000;
const { id, name } = RESIDENTS[0];
check(renameResident(session, id, "  Sir,   Trots-a-Lot! ") === "Sir Trots-a-Lot" && getResident(session, id).name === "Sir Trots-a-Lot", "a new name is cleaned and kept");
check(renameResident(session, id, "!") === name && cleanHorseName("x".repeat(80)).length === 24, "an unusable name puts the old one back");
renameResident(session, id, "Sir Trots");
recordStart(session, id, 1); recordStart(session, id, 4); recordGroom(session, id); giveTreat(session, id);
const back = getResident(PlayerSession.fromJSON(JSON.parse(JSON.stringify(session.toJSON()))), id);
check(back.name === "Sir Trots" && back.starts === 2 && back.wins === 1 && same(back.last, [4, 1]) && isGroomed(back) && back.treats === 1, "a horse's name, record and grooming survive a save");
let runs = 0;
for (let i = 0; i < 40; i++) runs += generateRace(session).entries.some((h) => h.name === "Sir Trots");
check(runs > 0, "a renamed horse races under its new name");

for (const [view, bucket, activityId] of [["horse-racing", "horseRacing", "horse_racing"], ["dressage", "dressage", "dressage"], ["jumper", "jumper", "jumper"]]) {
  const card = generateRace(null);
  const slip = [{ betType: "win", picks: [1], amount: 100, per2: raceMarket(card).price("win", [1]) }];
  const before = session.wallet.balance;
  const cleared = [];
  // Decided and paid for: the slip is already settled, so closing the terminal must not hand anything back.
  session.wallet.debit(100, activityId, "tickets");
  const { payout } = settleTicket(slip[0], simulateRace(card));
  if (payout) session.wallet.credit(payout, activityId, "payout");
  const runtime = { [bucket]: { card, slip: [], live: slip, settled: [{ ticket: slip[0], payout }], sitting: { net: payout - 100, events: 1 }, phase: "bet" } };
  teardownHostedView({ session, runtime, clearActivityVisit: (a) => cleared.push(a) }, view);
  check(session.wallet.balance === before - 100 + payout && runtime[bucket].live === null && cleared.includes(activityId), `${view}: leaving mid-event refunds nothing and clears the table`);
}

if (failures) { console.error(`${failures} racing check(s) failed`); process.exit(1); }
console.log("racing: all checks passed");
