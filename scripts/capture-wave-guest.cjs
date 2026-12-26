/**
 * Photographs the guest in the rubber ring, pose by pose, for the wave pool's flat painter.
 *
 *   python3 -m http.server 8000 --directory docs
 *   node scripts/capture-wave-guest.cjs [--base http://localhost:8000]
 *
 * Writes docs/assets/venues/sets/wave-guest.webp: the FRAMES of js/ui/wave-pool-2d.js in
 * order. Run it again when the guest, the poses or the frames change. Needs Playwright with Chromium.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const at = process.argv.indexOf("--base");
const BASE = at < 0 ? "http://localhost:8000" : process.argv[at + 1];
const OUT = path.join(__dirname, "..", "docs", "assets", "venues", "sets", "wave-guest.webp");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", (err) => { console.error(err.message); process.exitCode = 1; });
  await page.goto(`${BASE}/404.html?quality=high`);
  const image = await page.evaluate(async () => {
    const THREE = await import("/vendor/three.bundle.js");
    const { createFigure, floatRing } = await import("/js/ui/wave-pool-3d.js");
    const { FRAMES, SHEET } = await import("/js/ui/wave-pool-2d.js");
    const { CAMERA, HOURS, RING, WavePool } = await import("/js/ui/wave-motion.js");
    const SHARP = 2;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(SHEET.cell * SHARP, SHEET.cell * SHARP);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const noon = HOURS[1];
    const key = new THREE.DirectionalLight(noon.key, noon.power); key.position.set(...noon.from);
    const rim = new THREE.DirectionalLight(0x9ae8ff, 1.3); rim.position.set(2.5, 1.2, -3);
    scene.add(key, rim, new THREE.HemisphereLight(noon.sky, noon.ground, noon.fill));
    // From where the still's camera sees the ring.
    const eye = [0, CAMERA.eye[1] - 0.14, CAMERA.eye[2] - RING.z];
    const camera = new THREE.PerspectiveCamera((Math.atan(SHEET.metres / 2 / Math.hypot(...eye)) * 360) / Math.PI, 1, 0.5, 20);
    camera.position.set(...eye); camera.lookAt(0, 0, 0);
    const sheet = Object.assign(document.createElement("canvas"), { width: SHEET.cell * SHEET.across, height: SHEET.cell * Math.ceil(FRAMES.length / SHEET.across) });
    const ctx = sheet.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const figure = createFigure();
    for (const [i, frame] of FRAMES.entries()) {
      let shown = figure.group;
      if (frame.float) { shown = floatRing(frame.float, 1); shown.rotation.y = frame.float.kind === "ring" ? 0.3 : -0.12; shown.position.y = -0.15; } else {
        const { guest } = new WavePool();
        Object.assign(guest.act, frame.act);
        guest.idle.stroke = (frame.stroke ?? 0) * Math.PI * 2;
        guest.soaked = Boolean(frame.soaked);
        guest.pitch[0] = ((frame.pitch ?? 0) * Math.PI) / 180;
        guest.yaw[0] = ((frame.yaw ?? 0) * Math.PI) / 180;
        for (let n = 0; n < 12; n += 1) figure.pose(guest, 0.05, 1.37 + i * 0.21 + n * 0.05, false);
      }
      scene.add(shown);
      renderer.render(scene, camera);
      scene.remove(shown);
      ctx.drawImage(renderer.domElement, (i % SHEET.across) * SHEET.cell, Math.floor(i / SHEET.across) * SHEET.cell, SHEET.cell, SHEET.cell);
    }
    return sheet.toDataURL("image/webp", 0.86);
  });
  fs.writeFileSync(OUT, Buffer.from(image.split(",")[1], "base64"));
  console.log(OUT, Math.round(fs.statSync(OUT).size / 1024), "KB");
  await browser.close();
})();
