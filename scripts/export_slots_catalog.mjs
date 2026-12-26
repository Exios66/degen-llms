#!/usr/bin/env node
/**
 * Export slot machine catalog from docs/js/slots.js for Python parity sync.
 *
 *   node scripts/export_slots_catalog.mjs          rewrite mandalay_bay/data/slots_catalog.json
 *   node scripts/export_slots_catalog.mjs --check  exit 1 (writing nothing) if that file is stale
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const mod = await import(pathToFileURL(join(root, "docs/js/slots.js")).href);
const out = mod.MACHINES.map((m) => ({
  id: m.id,
  name: m.name,
  minBet: m.minBet,
  maxBet: m.maxBet,
  symbols: m.symbols,
  paytable: m.paytable,
  tagline: m.tagline ?? "",
  blankStops: m.blankStops,
  feature: m.feature ?? null,
  cherryRules: Boolean(m.cherryRules),
  progressive: Boolean(m.progressive),
  progressivePoolId: m.progressivePoolId ?? null,
  jackpotRequiresMaxBet: Boolean(m.jackpotRequiresMaxBet),
  progressiveContributionRate: m.progressiveContributionRate ?? 0,
  progressiveSeed: m.progressiveSeed ?? 0,
  jackpotKey: m.jackpotKey ?? null,
  salonOnly: Boolean(m.salonOnly),
  destinationOnly: Boolean(m.destinationOnly),
  destinationId: m.destinationId ?? null,
  homeOnly: Boolean(m.homeOnly),
}));
const target = join(root, "mandalay_bay/data/slots_catalog.json");
const json = JSON.stringify(out, null, 2);
if (process.argv.includes("--check")) {
  const current = existsSync(target) ? readFileSync(target, "utf8") : "";
  if (current !== json) {
    console.error(
      "mandalay_bay/data/slots_catalog.json is stale versus docs/js/slots.js. "
        + "Run: node scripts/export_slots_catalog.mjs",
    );
    process.exit(1);
  }
  console.log(`slots_catalog.json is current (${out.length} machines)`);
} else {
  writeFileSync(target, json);
  console.log(`Exported ${out.length} machines`);
}
