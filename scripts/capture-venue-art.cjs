/**
 * Photographs the resort's 3D rooms for the casino's menu cards and backdrops.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-venue-art.cjs [id ...] [--out <dir>] [--base http://localhost:8000] [--draft]
 *
 * Writes docs/assets/venues/<id>.webp. Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const OUT = option("--out", path.join(__dirname, "..", "docs", "assets", "venues"));
const BASE = option("--base", "http://localhost:8000");
/** `--draft` takes small, fast stills for choosing camera angles. */
const DRAFT = args.includes("--draft") && Boolean(args.splice(args.indexOf("--draft"), 1));
const SIZE = DRAFT ? { width: 640, height: 360 } : { width: 1280, height: 720 };

/** id: [room, camera position, looking at, field of view], in tiles. */
const SHOTS = require("./venue-shots.json");

(async () => {
  const wanted = args.length ? args : Object.keys(SHOTS);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: SIZE });
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  await page.goto(`${BASE}/404.html?quality=${DRAFT ? "low" : "high"}`);
  await page.evaluate(() => { document.body.innerHTML = '<div id="room" style="position:fixed;inset:0"></div>'; });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of wanted) {
    const [room, eye, at, fov] = SHOTS[id];
    const webp = await page.evaluate(async ([map, eye, at, fov]) => {
      const { mountRoom } = await import("/rpg/js/world3d/showcase.js");
      const view = await mountRoom(document.getElementById("room"), map, () => ({ eye, at, fov }));
      // A few beats of play so fountains, lamps and people are mid-motion.
      // Always the same moment, or a truck drives through the picture.
      let now = 1000;
      const beats = (n) => { for (let i = 0; i < n; i += 1) view.stage.frame((now += 100)); };
      // The town comes in over the painted sky once its pictures are there.
      beats(2); await view.outside(); beats(2);
      const url = view.canvas.toDataURL("image/webp", 0.84);
      view.destroy();
      return url;
    }, [room, eye, at, fov]);
    fs.writeFileSync(path.join(OUT, `${id}.webp`), Buffer.from(webp.split(",")[1], "base64"));
    console.log(id);
  }
  await browser.close();
})();
