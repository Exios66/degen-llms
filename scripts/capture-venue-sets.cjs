/**
 * Photographs the venue stage sets and cut-outs in venue-sets.js.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-venue-sets.cjs [id ...] [--out <dir>] [--base http://localhost:8000] [--draft]
 *
 * Writes docs/assets/venues/sets/<id>.webp and prints where each set's named
 * points fall in its picture. Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const OUT = option("--out", path.join(__dirname, "..", "docs", "assets", "venues", "sets"));
const BASE = option("--base", "http://localhost:8000");
const DRAFT = args.includes("--draft") && Boolean(args.splice(args.indexOf("--draft"), 1));
const SIZE = DRAFT ? { width: 720, height: 480 } : { width: 1200, height: 800 };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: SIZE });
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  page.on("console", (msg) => { if (/unknown prop/.test(msg.text())) console.error(msg.text()); });
  await page.route("**/__*-sets.js", (route) => route.fulfill({ path: path.join(__dirname, new URL(route.request().url()).pathname.slice(3)), contentType: "text/javascript" }));
  await page.goto(`${BASE}/404.html?quality=${DRAFT ? "medium" : "high"}`);
  await page.evaluate(() => { document.body.innerHTML = '<div id="room" style="position:fixed;inset:0"></div>'; });
  const { sets, sprites } = await page.evaluate(async () => {
    const { SETS, SPRITES } = await import("/__venue-sets.js");
    const { HOTEL_SETS, HOTEL_SPRITES } = await import("/__hotel-sets.js");
    const sizes = Object.entries({ ...SETS, ...HOTEL_SETS }).map(([id, set]) => [id, set.size ?? null]);
    return { sets: Object.fromEntries(sizes), sprites: Object.keys({ ...SPRITES, ...HOTEL_SPRITES }) };
  });
  // Views of the city hang in the hotel windows; they are not pictures of their own.
  const wanted = args.length ? args : [...Object.keys(sets).filter((id) => !id.startsWith("vista-")), ...sprites];
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of wanted) {
    if (sprites.includes(id)) {
      const image = await page.evaluate(async (name) => (await import("/__venue-sets.js")).cutOut(name), id);
      fs.writeFileSync(path.join(OUT, `${id}.webp`), Buffer.from(image.split(",")[1], "base64"));
      console.log(id);
      continue;
    }
    const [width, height] = sets[id] ?? [SIZE.width, SIZE.height];
    const scale = DRAFT && sets[id] ? 0.6 : 1;
    await page.setViewportSize({ width: Math.round(width * scale), height: Math.round(height * scale) });
    const { image, marks } = await page.evaluate(async (name) => (await import("/__venue-sets.js")).photograph(document.getElementById("room"), name), id);
    fs.writeFileSync(path.join(OUT, `${id}.webp`), Buffer.from(image.split(",")[1], "base64"));
    console.log(id, JSON.stringify(marks));
  }
  await browser.close();
})();
