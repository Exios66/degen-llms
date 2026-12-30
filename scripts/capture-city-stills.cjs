/**
 * Draws the stills of Las Vegas that the casino's pages show before (or instead of) their live views: the balcony and the kerb of each stop on the
 * Strip, at the resort's four hours. The frames are SIGHTS in docs/js/ui/city-scene.js, the town is docs/js/gfx/skyline.js.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-city-stills.cjs [id ...] [--out <dir>] [--base http://localhost:8000]
 *
 * Writes docs/assets/venues/sets/<id>-<hour>.webp. Needs Playwright with Chromium.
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

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  await page.goto(`${BASE}/404.html`);
  const ids = await page.evaluate(async () => Object.keys((await import("/js/ui/city-scene.js")).SIGHTS).filter((id) => !id.startsWith("out-")));
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of args.length ? args : ids) for (let hour = 0; hour < 4; hour += 1) {
    const url = await page.evaluate(async ([name, phase]) => {
      const [{ SIGHTS, framing }, { PHASE_CLOCK, cityPicture }] = await Promise.all([import("/js/ui/city-scene.js"), import("/js/gfx/skyline-frames.js")]);
      const [place, options] = framing(name); const { size: [width, height], quality = 0.78 } = SIGHTS[name];
      return (await cityPicture(place, { ...options, width, height, quality: "ultra", clock: PHASE_CLOCK[phase] })).toDataURL("image/webp", quality);
    }, [id, hour]);
    const data = Buffer.from(url.split(",")[1], "base64");
    fs.writeFileSync(path.join(OUT, `${id}-${hour}.webp`), data);
    console.log(`${id}-${hour}`, `${Math.round(data.length / 1024)} KB`);
  }
  await browser.close();
})();
