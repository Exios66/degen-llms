/**
 * Photographs every dish, drink and bottle on the resort's menus.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-table-stills.cjs [id ...] [--out <dir>] [--base http://localhost:8000] [--draft]
 *
 * Writes docs/assets/venues/table/<id>.webp, and <id>-left.webp for what is
 * still there after each sip or bite. The models are in scripts/table/. An id
 * may end in * to match many. Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const OUT = option("--out", path.join(__dirname, "..", "docs", "assets", "venues", "table"));
const BASE = option("--base", "http://localhost:8000");
/** `--draft` takes quick, grainy stills for shaping a model. */
const DRAFT = args.includes("--draft") && Boolean(args.splice(args.indexOf("--draft"), 1));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  page.on("console", (msg) => { if (msg.type() === "error" || /THREE/.test(msg.text())) console.error(msg.text().slice(0, 1200)); });
  await page.route("**/__table/*.js", (route) => route.fulfill({ path: path.join(__dirname, "table", path.basename(new URL(route.request().url()).pathname)), contentType: "text/javascript" }));
  await page.goto(`${BASE}/404.html`);
  const every = await page.evaluate(async () => (await import("/__table/stills.js")).ids());
  const wanted = args.length ? every.filter((id) => args.some((ask) => (ask.endsWith("*") ? id.startsWith(ask.slice(0, -1)) : id === ask))) : every;
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of wanted) {
    const began = Date.now();
    const image = await page.evaluate(async ([name, draft]) => (await import("/__table/stills.js")).take(name, { draft }), [id, DRAFT]);
    const bytes = Buffer.from(image.split(",")[1], "base64");
    fs.writeFileSync(path.join(OUT, `${id}.webp`), bytes);
    console.log(id, `${(bytes.length / 1024).toFixed(1)} KB`, `${((Date.now() - began) / 1000).toFixed(1)} s`);
  }
  await browser.close();
})();
