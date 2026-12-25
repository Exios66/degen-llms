/**
 * Makes the pictures a shared link and an installed app show, from the resort's own rooms.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-share-images.cjs [--base http://localhost:8000]
 *
 * Writes docs/assets/social/. Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const DOCS = path.join(__dirname, "..", "docs");
const OUT = path.join(DOCS, "assets", "social");
const at = process.argv.indexOf("--base");
const BASE = at < 0 ? "http://localhost:8000" : process.argv[at + 1];

/** The room, the camera in tiles, and the words over it. */
const CARDS = {
  "og-image": {
    room: "strip_sidewalk", eye: [9.6, 6.2, 27], look: [10.4, 2.9, 8], fov: 36,
    line: "A Las Vegas resort to walk through, and a casino floor that plays by the real odds.",
  },
  "og-rpg": {
    room: "main_resort", eye: [12.4, 5.6, 21.4], look: [13.4, -0.3, 11.4], fov: 40,
    line: "Walk the whole resort in 3D: thirty-three rooms and every table in the house.",
  },
};
const ICONS = { "apple-touch-icon": 180, "icon-192": 192, "icon-512": 512 };

const STYLE = `
  body { margin: 0; }
  #room, .shade { position: fixed; inset: 0; }
  #room canvas { width: 100% !important; height: 100% !important; }
  .shade { background: linear-gradient(80deg, rgba(13, 7, 20, 0.88), rgba(13, 7, 20, 0.45) 46%, transparent 76%), linear-gradient(0deg, rgba(13, 7, 20, 0.75), transparent 46%); }
  .words { position: fixed; left: 64px; bottom: 58px; width: 760px; }
  .words p { margin: 0; }
  .words .script { color: #ff9ac0; font: 400 58px/1 var(--font-script); text-shadow: 0 0 8px rgba(255, 90, 160, 0.85), 0 0 34px rgba(255, 60, 140, 0.6); }
  .words h1 { margin: -4px 0 18px; color: var(--brass-100); font: 400 100px/0.98 var(--font-display); white-space: nowrap; text-shadow: 0 4px 30px rgba(0, 0, 0, 0.6); }
  .words .line { max-width: 30em; color: #f4e6d0; font: 500 27px/1.35 var(--font-ui); }
`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  for (const [name, card] of Object.entries(CARDS)) {
    await page.goto(`${BASE}/404.html?quality=high`);
    await page.evaluate(async ({ style, card }) => {
      document.body.className = "";
      document.body.innerHTML = `<style>${style}</style><div id="room"></div><div class="shade"></div>
        <div class="words"><p class="script">Welcome to</p><h1>The Mandalay Bay</h1><p class="line">${card.line}</p></div>`;
      const { mountRoom } = await import("/rpg/js/world3d/showcase.js");
      const view = await mountRoom(document.getElementById("room"), card.room, () => ({ eye: card.eye, at: card.look, fov: card.fov }));
      // Always the same moment, or a truck drives through the picture.
      let now = 1000;
      const beats = (n) => { for (let i = 0; i < n; i += 1) view.stage.frame((now += 100)); };
      // The town comes in over the painted sky once its pictures are there.
      beats(2); await view.outside(); beats(2);
      // The canvas is read before the browser clears it.
      const still = new Image();
      still.src = view.canvas.toDataURL("image/png");
      await still.decode();
      still.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      view.destroy();
      document.getElementById("room").replaceChildren(still);
      await document.fonts.ready;
    }, { style: STYLE, card });
    await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 86 });
    console.log(name);
  }
  const svg = fs.readFileSync(path.join(DOCS, "favicon.svg"), "utf8");
  for (const [name, size] of Object.entries(ICONS)) {
    await page.setViewportSize({ width: size, height: size });
    // Phones round the corners themselves, so the icon fills its square.
    await page.setContent(`<style>body { margin: 0; } svg { display: block; width: ${size}px; height: ${size}px; }</style>${svg.replace('rx="14"', "")}`);
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log(name);
  }
  await browser.close();
})();
