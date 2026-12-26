/**
 * What moves in a basin whose corals are cubes: shoals of fish of cubes, bubbles, and the light that the waves throw on the back.
 *   const reef = new Reef({ box: [x0, y0, z0, x1, y1, z1] }, { quality, probe });      metres of the walk, inside the glass
 *   scene.add(reef.group); reef.tick(seconds, calm);
 */
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from "../../../vendor/three.bundle.js";
import { worldMaterial } from "../traced/light.js";
import { NO_MIRROR } from "../post.js";

/** Fish from the side, looking right: a letter a cube. Capitals are three cubes thick, small letters one; the tail stands by itself so that it can beat. */
const KINDS = [
  { name: "clown", cube: 0.016, of: 9, colours: { O: 0xf58220, W: 0xfbf7ef, K: 0x1a1518, o: 0xe06a14 }, tail: ["o.", "oo", "oo", "o."], body: ["...oo...", ".OWWOOO.", "OOWWOWKO", "OOWWOWOO", ".OWWOOO.", "...oo..."] },
  { name: "tang", cube: 0.02, of: 8, colours: { B: 0x2467d8, K: 0x10183c, y: 0xf6cf30, W: 0xf4f8ff }, tail: ["yy", "y.", "y.", "yy"], body: ["..BBBB..", ".BKKKBB.", "BKBBKBWB", "BBKKBBBB", ".BBBBBB.", "..BBBB.."] },
  { name: "butterfly", cube: 0.017, of: 9, colours: { Y: 0xffd83a, K: 0x241c18, W: 0xfffbe8, y: 0xf0b81c }, tail: ["y.", "yy", "yy", "y."], body: ["..yyyy..", ".YYYYKY.", "YYWYYKYY", "YYWWYKWY", "YYWYYKYY", ".YYYYKY.", "..yyyy.."] },
  { name: "neon", cube: 0.011, of: 26, colours: { C: 0x3fd8ee, R: 0xee4a48, K: 0x12222c }, tail: ["R.", "RR", "R."], body: [".CCCCC.", "CCCCCKC", "RRRRCC."] },
  { name: "angel", cube: 0.021, of: 4, colours: { W: 0xf6f1e4, K: 0x201c24, G: 0xe6b544, w: 0xe8dfca }, tail: ["w.", "ww", "ww", "w."], body: ["w.......", "ww......", ".wWKW...", ".WWKWWK.", "GWWKWWKG", "GWWKWWKW", ".WWKWWK.", ".wWKW...", "ww......", "w......."] },
  { name: "grouper", cube: 0.024, of: 2, colours: { G: 0x9aa65a, D: 0x6e7a3e, K: 0x15180f, L: 0xc9cf90 }, tail: ["D.", "DD", "DD", "D."], body: ["....DDDD.....", "..GGDGGDGGG..", ".GGDGGDGGGKG.", "GGGGGDGGDGGGG", "GGDGGGGGGGGLL", ".LLLLLLLLLLL.", "...DD..DD...."] },
];

/** A drawing in cubes as one geometry with colours, looking along +x; `dx` cubes from the middle. */
export function solid(rows, colours, cube, dx, wide) {
  const place = []; const normal = []; const color = []; const index = []; const c = new Color(); const h = rows.length; const box = new BoxGeometry(1, 1, 1); const from = box.attributes.position; const facing = box.attributes.normal;
  const thick = (i, j) => { const row = rows[j] ?? ""; const letter = row[i] ?? "."; if (letter === ".") return 0; const edge = (row[i + 1] ?? ".") === "." || (row[i - 1] ?? ".") === "."; return wide && !edge && letter === letter.toUpperCase() ? 2 : 1; };
  const full = (i, j, k) => thick(i, j) > Math.abs(k);
  rows.forEach((row, j) => [...row].forEach((letter, i) => {
    for (const k of [-1, 0, 1]) {
      if (!full(i, j, k)) continue; const shade = 0.94 + 0.12 * (((i * 7 + j * 13 + k * 5 + 5) % 5) / 4); c.setHex(colours[letter]);
      // Six sides of four corners each; what touches the next cube is not drawn.
      for (let side = 0; side < 6; side += 1) {
        const first = side * 4; if (full(i + facing.getX(first), j - facing.getY(first), k + facing.getZ(first))) continue; const start = place.length / 3;
        for (let v = first; v < first + 4; v += 1) { place.push((i + dx + 0.5 + from.getX(v)) * cube, (h / 2 - j - 0.5 + from.getY(v)) * cube, (k + from.getZ(v)) * cube); normal.push(facing.getX(v), facing.getY(v), facing.getZ(v)); color.push(c.r * shade, c.g * shade, c.b * shade); }
        index.push(start, start + 2, start + 1, start + 2, start + 3, start + 1);
      }
    }
  }));
  const out = new BufferGeometry(); out.setAttribute("position", new BufferAttribute(new Float32Array(place), 3)); out.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3)); out.setAttribute("color", new BufferAttribute(new Float32Array(color), 3)); out.setIndex(index); box.dispose(); return out;
}

/** The net of light under waves, and beams from above. */
const WATER = `uniform float uTime; varying vec2 vAt; uniform vec2 uSpan;
  float net(vec2 p) { float v = 0.0; for (int i = 0; i < 3; i++) { float k = float(i); p += 0.55 * sin(p.yx * 1.7 + uTime * vec2(0.42, 0.31) + k * 2.1); v += 1.0 / (0.25 + 5.0 * abs(sin(p.x * 1.3 + k) + cos(p.y * 1.5 - k))); } return v / 3.0; }
  void main() {
    vec2 cube = floor(vAt * uSpan / 0.05) * 0.05; float up = vAt.y; float caustic = pow(net(cube * 3.4), 2.0) * 0.55;
    float x = cube.x + up * 0.5; float beam = smoothstep(0.35, 1.0, 0.5 + 0.5 * sin(x * 2.3 + 0.4 * sin(uTime * 0.17))) * smoothstep(0.2, 1.0, 0.5 + 0.5 * sin(x * 5.9 - uTime * 0.21)); 
    gl_FragColor = vec4(vec3(0.20, 0.62, 0.78) * (caustic * (0.35 + 0.65 * up) + beam * up * up * 0.75), 1.0); }`;

/** Half of the part of its loop in which a fish turns round. */
const TURN = 0.025; const smooth = (x) => { const s = Math.min(1, x); return s * s * (3 - 2 * s); };
const TAU = Math.PI * 2; const at = new Vector3(); const turn = new Quaternion(); const beat = new Quaternion(); const size = new Vector3(); const whole = new Matrix4(); const tail = new Matrix4(); const UP = new Vector3(0, 1, 0);

export class Reef {
  constructor({ box }, { quality = "high", probe = null } = {}) {
    const [x0, y0, z0, x1, y1, z1] = box; const low = quality === "low"; this.box = box; this.group = new Group(); this.group.name = "reef"; this.owned = []; this.shoals = [];
    const material = worldMaterial(new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05, emissive: 0x16303c, emissiveIntensity: 0.25 }), { box: probe?.uniforms }); material.envMap = probe?.texture ?? null; this.owned.push(material);
    KINDS.forEach((kind, k) => {
      const count = low ? Math.ceil(kind.of / 2) : kind.of; const long = Math.max(...kind.body.map((r) => r.length)); const body = new InstancedMesh(solid(kind.body, kind.colours, kind.cube, -long / 2, true), material, count); const fin = new InstancedMesh(solid(kind.tail, kind.colours, kind.cube, -kind.tail[0].length, false), material, count);
      for (const mesh of [body, fin]) { mesh.frustumCulled = false; mesh.layers.set(NO_MIRROR); mesh.name = `fish-${kind.name}`; this.group.add(mesh); this.owned.push(mesh.geometry, mesh); }
      const shy = kind.name === "neon"; const fish = Array.from({ length: count }, (_, i) => { const r = (n) => { const s = Math.sin((k * 91 + i * 17 + n) * 12.9898) * 43758.5453; return s - Math.floor(s); }; return { lane: shy ? 0.35 + 0.3 * r(1) : 0.15 + 0.7 * r(1), high: shy ? 0.62 + 0.14 * r(2) : 0.34 + 0.5 * r(2), pace: shy ? 0.055 : 0.03 + 0.05 * r(3), at: shy ? 0.1 * k + 0.16 * r(4) : r(4), bob: 0.3 + 0.7 * r(5), big: 0.85 + 0.35 * r(6) }; });
      this.shoals.push({ body, fin, fish, half: (long / 2) * kind.cube, kind });
    });
    const water = new ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSpan: { value: { x: x1 - x0, y: y1 - y0 } } }, vertexShader: "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: WATER, blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide });
    const sheet = new Mesh(new PlaneGeometry(x1 - x0, y1 - y0), water); sheet.position.set((x0 + x1) / 2, (y0 + y1) / 2, z0 + 0.012); sheet.renderOrder = 1; sheet.layers.set(NO_MIRROR); sheet.name = "reef-light"; this.water = water; this.group.add(sheet); this.owned.push(water, sheet.geometry);
    const pearls = new InstancedMesh(new BoxGeometry(0.014, 0.014, 0.014), new MeshBasicMaterial({ color: 0xbfeaf4, transparent: true, opacity: 0.7, toneMapped: false }), low ? 16 : 48); pearls.frustumCulled = false; pearls.layers.set(NO_MIRROR); pearls.name = "reef-bubbles"; this.pearls = pearls; this.group.add(pearls); this.owned.push(pearls.geometry, pearls.material, pearls);
    this.tick(0, false);
  }

  tick(seconds, calm) {
    const t = calm ? 12 : seconds; const [x0, y0, z0, x1, y1, z1] = this.box; const wide = x1 - x0; const high = y1 - y0; const deep = z1 - z0; this.water.uniforms.uTime.value = t;
    for (const { body, fin, fish, half } of this.shoals) {
      fish.forEach((f, i) => {
        // There (phase 0 to a half) and back in a long loop; round both ends they turn on the spot, always the same way.
        const phase = (f.at + t * f.pace * 0.35) % 1; const go = 1 - Math.abs(phase * 2 - 1); const ahead = (phase + TURN) % 1; const yaw = Math.PI * (ahead < 0.5 ? 1 + smooth(ahead / (2 * TURN)) : smooth((ahead - 0.5) / (2 * TURN)));
        const x = x0 + 0.35 + (wide - 0.7) * go; const y = y0 + high * f.high + Math.sin(t * f.bob + i) * 0.035; const z = z0 + 0.1 + (deep - 0.2) * f.lane + Math.sin(t * 0.3 * f.bob + i * 2) * 0.03;
        turn.setFromAxisAngle(UP, yaw + Math.sin(t * (5 + f.bob * 3) + i) * 0.07); size.setScalar(f.big); whole.compose(at.set(x, y, z), turn, size); body.setMatrixAt(i, whole);
        beat.setFromAxisAngle(UP, Math.sin(t * (6 + f.bob * 4) + i + 0.8) * 0.45); tail.compose(at.set(-half, 0, 0), beat, size.setScalar(1)); tail.premultiply(whole); fin.setMatrixAt(i, tail);
      });
      body.instanceMatrix.needsUpdate = fin.instanceMatrix.needsUpdate = true;
    }
    const { pearls } = this; for (let i = 0; i < pearls.count; i += 1) { const source = i % 4; const rise = (i * 0.618 + t * (0.16 + 0.05 * (i % 3))) % 1; at.set(x0 + wide * [0.12, 0.38, 0.66, 0.9][source] + Math.sin(rise * TAU * 1.5 + i) * 0.03, y0 + 0.25 + (high - 0.3) * rise, z0 + deep * (0.3 + 0.12 * (i % 4))); whole.compose(at, turn.identity(), size.setScalar(0.5 + rise * 0.7)); pearls.setMatrixAt(i, whole); }
    pearls.instanceMatrix.needsUpdate = true;
  }

  dispose() { for (const o of this.owned) o.dispose?.(); this.group.clear(); }
}
