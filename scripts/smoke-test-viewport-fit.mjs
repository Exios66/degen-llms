#!/usr/bin/env node
/**
 * Smoke checks for shared responsive viewport CSS contracts.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const css = (...parts) => join(root, "docs", "css", ...parts);

let failed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failed += 1;
  } else {
    console.log(`ok  — ${msg}`);
  }
}

const casino = readFileSync(css("casino.css"), "utf8");
const dining = readFileSync(css("dining-overlay.css"), "utf8");
const bar = readFileSync(css("bar-overlay.css"), "utf8");
const pool = readFileSync(css("pool-overlay.css"), "utf8");
const balcony = readFileSync(css("balcony-smoke-overlay.css"), "utf8");
const phone = readFileSync(css("rewards-phone.css"), "utf8");
const strip = readFileSync(css("strip-destinations.css"), "utf8");
const indexHtml = readFileSync(join(root, "docs", "index.html"), "utf8");

check(casino.includes("--app-vh"), "casino.css defines --app-vh");
check(casino.includes("--overlay-max-h"), "casino.css defines --overlay-max-h");
check(casino.includes("--safe-top"), "casino.css defines safe-area tokens");
check(casino.includes("@supports (height: 100dvh)"), "casino.css has 100dvh @supports fallback");
check(casino.includes("min-height: var(--app-vh)"), "html/body use --app-vh");
check(casino.includes("var(--app-fab-clearance)"), "#app clears Rewards FAB");
check(casino.includes("@media (max-height: 700px)"), "short-height 700px MQ present");
check(casino.includes("@media (max-height: 500px)"), "short-height 500px MQ present");
const arcade = readFileSync(css("screens", "arcade.css"), "utf8");
check(/\.cab \{[^}]*height: var\(--app-vh\);[^}]*max-height: 100%/.test(arcade), "arcade cabinet never outgrows the viewport");
check(/\.cab__stage \{[^}]*container-type: size/.test(arcade), "arcade picture is sized from the room it has");
check(arcade.includes("@media (max-height: 500px)"), "arcade cabinet has a phone landscape layout");
const walk = readFileSync(join(root, "docs", "rpg", "css", "rpg.css"), "utf8");
check(/\.terminal-host-mount \{[^}]*min-height: 0;[^}]*overflow: auto/.test(walk), "a game in the walk scrolls inside its panel");

check(indexHtml.includes("viewport-fit=cover"), "index.html viewport-fit=cover");

check(/\.venue \{[^}]*height: var\(--app-vh\);[^}]*overflow: clip/.test(dining), "a venue is exactly as tall as the screen");
check(/\.venue__body \{[^}]*max-height: var\(--overlay-max-h\);[^}]*overflow-y: auto/.test(dining), "a venue's room scrolls inside the frame");
check(dining.includes("@media (max-height: 500px)"), "venues have a layout for a phone on its side");
for (const [name, file] of Object.entries({ PoolComplexOverlay: "pool", BarOverlay: "bar", DiningOverlay: "dining", BalconySmokeOverlay: "balcony" })) {
  const source = readFileSync(join(root, "docs", "js", `${name}.js`), "utf8");
  check(/extends VenueOverlay/.test(source), `the ${file} overlay uses the shared venue frame`);
}
for (const [name, sheet] of Object.entries({ dining, bar, pool, balcony })) {
  check(!/min-height: (min\(|[4-9]\d\dpx|9\dv?h)/.test(sheet), `${name} never forces a height taller than a phone`);
}

check(/\.rewards-phone-shell \{[^}]*max-height: calc\(var\(--app-vh/.test(phone), "the phone never outgrows the screen");
check(/\.rewards-lcd-body \{[^}]*min-height: 0;[^}]*overflow-y: auto/.test(phone), "the phone's screens scroll inside it");
check(phone.includes("@media (max-height: 500px)"), "the phone has a layout for a low window");

const destList = strip.match(/\.strip-dest-list \{([^}]*)\}/)?.[1] ?? "";
check(destList.includes("minmax(min(260px, 100%), 1fr)"), "strip dest list fits its container at any width");
check(!/overflow|max-height/.test(destList), "strip dest list scrolls with the page, not inside it");
check(/\.strip-art \{[^}]*height: clamp\(\d+px, \d+vh, \d+px\)/.test(strip), "the arrival picture gives way on short screens");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nAll viewport-fit smoke checks passed.");
