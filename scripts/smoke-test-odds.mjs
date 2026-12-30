/**
 * Checks every odds report against the engine it describes. Each game has a
 * module in scripts/odds-checks/ that plays the real engine and compares.
 */
import { existsSync } from "node:fs";
import { ODDS_MODULES, oddsReport, oddsSampler } from "../docs/js/odds/index.js";

let failures = 0;
const check = (ok, message) => { if (!ok) failures += 1; console.log(`${ok ? "ok" : "FAIL"} ${message}`); };

for (const game of Object.keys(ODDS_MODULES)) {
  const report = await oddsReport(game);
  check(Boolean(report.title && report.lead && report.method) && report.rows.length > 0, `${game}: report is complete`);
  check(report.rows.every((r) => r.bet && (r.chance == null || (r.chance >= 0 && r.chance <= 1)) && (r.edge == null || (Number.isFinite(r.edge) && r.edge <= 1))), `${game}: figures are in range`);
  const sampler = await oddsSampler(game);
  check(Number.isFinite(sampler.edge) && sampler.sd > 0 && Number.isFinite(sampler.draw(() => 0.5)), `${game}: sampler works`);
  const file = new URL(`./odds-checks/${game}.mjs`, import.meta.url);
  check(existsSync(file), `${game}: has an engine check`);
  if (existsSync(file)) await (await import(file)).default(check);
}
if (failures) { console.error(`${failures} odds check(s) failed`); process.exit(1); }
console.log("odds: all checks passed");
