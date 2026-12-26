/**
 * A room whose light was traced (docs/assets/world/<map id>/, see js/gfx/traced/room-files.js), in the place of one that RoomBuilder puts together.
 * The plan is still the map's: walls, doors, collisions and words. What there is to be seen comes from the room's own model.
 *
 * The room is there at once and empty; `ready` resolves when it can be shown and rejects if its files cannot be had, and then the view builds the old one.
 */
import {
  Box3, Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Scene, Vector3,
} from "../../../vendor/three.bundle.js";
import { SHARED, SKY, canvasTexture } from "../../../js/gfx/kit.js";
import { NO_MIRROR } from "../../../js/gfx/post.js";
import { Skyline } from "../../../js/gfx/skyline.js";
import { loadLook } from "../../../js/gfx/skyline-sums.js";
import { looseWater } from "../../../js/gfx/surf.js";
import { ROOM } from "../../../js/gfx/traced/light.js";
import { Materials } from "../../../js/gfx/traced/materials.js";
import { loadCubes, loadRoom } from "../../../js/gfx/traced/room-files.js";
import { TracedLight } from "../../../js/gfx/traced/room-light.js";
import { PLATES, plates, playScreens, screenSize } from "../../../js/gfx/traced/screens.js";
import { PLACES } from "../../../js/gfx/vegas/data.js";
import { PICTURES } from "../../../js/gfx/vegas/pictures.js";
import { livingCubes } from "../../../js/gfx/voxel/cubify.js";
import { Pond } from "../../../js/gfx/voxel/pond.js";
import { Reef } from "../../../js/gfx/voxel/reef.js";
import { RoomCubes, probeFor } from "../../../js/gfx/voxel/room-cubes.js";
import { Sea } from "../../../js/gfx/voxel/sea.js";
import { Things } from "../../../js/gfx/voxel/things.js";
import { Room } from "./RoomBuilder.js";
import { Traffic } from "./Traffic.js";

/** How the walk looks at a traced room unless its file says otherwise: from a little over a tall man's head, as one walks behind a friend. */
const CAMERA = { pitch: 10.5, dist: 7.6, fov: 46, look: 1.5, ahead: 1.1, rise: 0.7, margin: 0.7 };
/** The box round the guest that the shadow of the figures covers. */
const SHADOW = 26;
/** Dark places under feet at once: three for everybody who stands on the ground. */
const CROWD = 240;
const v = new Vector3(); const w = new Vector3(); const seat = new Vector3(); const right = new Vector3(); const above = new Vector3(); const UP = new Vector3(0, 1, 0); const place = new Matrix4(); const box = new Box3();

/** The dark between a figure's feet and the floor, which no lamp's shadow map is fine enough for. */
function footprints() {
  const map = canvasTexture("footprint", 64, 64, (ctx) => { const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31); for (let i = 0; i <= 8; i += 1) { const r = i / 8; g.addColorStop(r, `rgba(0,0,0,${(0.86 * (1 - r) ** 1.7).toFixed(3)})`); } ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); });
  const flat = new PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2); const mesh = new InstancedMesh(flat, new MeshBasicMaterial({ map, color: 0, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), CROWD);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.layers.set(NO_MIRROR); mesh.name = "footprints"; return mesh;
}

/** `"y>6.4"`: whether the camera stands where this thing is not to be drawn; `g` is how far south the guest stands, `&` joins rules. */
function hiding(rule) { const all = rule.split("&").map((part) => { const [, axis, sign, at] = /^\s*([xyzg])\s*([<>])\s*(-?[\d.]+)/.exec(part) ?? []; return axis ? (eye) => { const is = axis === "g" ? SHARED.uFocus.value.z : eye[axis]; return sign === ">" ? is > at : is < at; } : () => false; }); return (eye) => all.every((is) => is(eye)); }

export class TracedRoom extends Room {
  _build() {
    this.traced = true; this.scene = new Scene(); this.scene.userData.ceiling = Infinity; this.scene.userData.traced = true;
    this.still = new Group(); this.still.name = "still"; this.figures = new Group(); this.figures.name = "figures"; this.scene.add(this.still, this.figures); this.scene.userData.still = [this.still];
    this.pool = []; this.air = []; this.passing = []; this.hidden = []; this.tickers = []; this.vignette = 0.16; this.bloom = 3.2; this._lamps = this._glow = this._windows = 1; this.skied = Boolean(this.theme.outdoor || this.theme.view);
    this.theme = { ...this.theme, cam: { ...CAMERA }, lens: 0, haze: { ...this.theme.haze, amount: 0 }, grade: { sat: 1, contrast: 1, bloom: 0.2, shadow: 0, light: 0xffffff } };
    this.light.timed = true; this._doors();
    this.sun = new DirectionalLight(0xffffff, 0); this.hemi = new HemisphereLight(0xffffff, 0xffffff, 0); this.scene.add(this.sun, this.sun.target, this.hemi);
    if (this.tier.shadows) {
      this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(Math.min(2048, this.tier.shadows)); const cam = this.sun.shadow.camera; cam.right = cam.top = SHADOW / 2; cam.left = cam.bottom = -SHADOW / 2; cam.near = 1; cam.far = 70;
      this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02; this.sun.shadow.radius = 3.2;
    }
    this.feet = footprints(); this.scene.add(this.feet); this.shade = this.sunDir = new Vector3(0.25, 1, 0.2).normalize();
    this.ready = this._arrive();
  }

  /** No glowing mats and no frames: doors stand in the model. Their names and ways are the map's. */
  _doors() {
    this.doorViews = this.doors.map((door) => ({ x: door.x, y: door.y, side: this.doorSide(door), label: door.label ?? this.doorLabel?.(door.targetMap) ?? "", door, signed: this.dressing?.signed?.includes(door.targetMap) ?? false, high: this.dressing?.labelAt?.[door.targetMap] ?? null }));
  }

  async _arrive() {
    const [files, look] = await Promise.all([loadRoom(this.mapId, this.quality === "low"), loadLook()]); if (this.over) return this;
    const { spec } = files; this.spec = spec; Object.assign(this.theme.cam, spec.camera); Object.assign(this.theme.grade, spec.grade); const { signed = [], labels = {} } = spec; for (const d of this.doorViews) { d.signed ||= signed.includes(d.door.targetMap); d.hang = labels[d.door.targetMap]; }
    this.lighting = new TracedLight(files, look, { quality: this.quality }); this.materials = new Materials(files.library, this.quality);
    this.lighting.onProbe = (probe) => this._mirrored(probe); this._city(spec);
    const arrived = this.lighting.arrive(this.light.at(this.clock).hour, this.bearing); this._model(files.model.scene, spec); if (files.cubes) this._cubes(files.cubes); if (spec.reef) this._swim(spec.reef); if (spec.pond) this._koi(spec.pond); const sea = spec.sea && this._sea(spec.sea); if (spec.things) await this._furnish(spec.things); if (this.over) return this;
    await Promise.all([arrived, sea, this.materials.ready, this.city?.ready, this.ring?.ready]); if (this.over) return this;
    await this.lighting.maps.need(this.lighting.shares); this._live(); if (this.screens) this.tickers.push(playScreens(this.screens, this.quality)); await this._drive(spec); if (this.over) return this; this._keep(spec); if (spec.water !== false) this._pools(); this._spouts(spec); this._paint(); if (this.cubes?.mirrors && this.tier.mirror) this._reflect().catch((error) => { console.warn(error); }); return this;
  }

  /**
   * The town: round an outdoor room, or behind the panes of an indoor one, in true perspective and sharp. A place may have two pictures: `<place>_front`, fine,
   * of what the walk looks at, and the full circle, for what the room mirrors and for photographs that look aside.
   * `behind`: its windows lie behind the guest's back; only a photographer turns round to them, and the town comes when one does.
   */
  _city(spec) {
    const own = this.theme.city === true ? {} : this.theme.city ?? {}; const glass = [this.theme.glass ?? []].flat()[0]; const at = spec.city?.place ?? own.place ?? glass?.place ?? this.mapId;
    if (spec.city === false || !(typeof at === "object" || PLACES[at])) return;
    const bearing = spec.city?.bearing ?? own.bearing; const front = `${at}_front`; const look = (place, options) => { const view = new Skyline(place, { quality: this.quality, linear: true, lens: spec.city?.lens ?? 1, dip: spec.city?.dip ?? 0, bright: spec.city?.bright, lit: spec.city?.lit, bearing, soft: 0.8, ...options }); this.scene.add(view.group); this.scene.userData.still.push(view.group); return view; };
    if (spec.city?.behind) { this._round = () => look(at); return; }
    const fine = typeof at === "string" && PICTURES[front] && (this.quality !== "low" || (spec.city?.sharp && (globalThis.devicePixelRatio ?? 1) >= 2)); this.city = fine ? look(PLACES[at], { name: front, sharp: true }) : look(at);
    if (fine) { this.ring = look(at, { quality: "low" }); this.ring.group.visible = false; this._round = () => look(at); }
    if (spec.ground) this.city.meet(spec.ground.middle ?? [15, 15], spec.ground.half ?? [15, 15], spec.ground.y ?? 0, spec.ground.reach);
  }

  /** A photographer looks farther round than the fine picture goes. */
  aside(on) {
    if (!this._round || Boolean(this._aside) === on) return; this._aside = on;
    if (on && !this.around) { this.around = this._round(); this.around.show(this.light.hour); this.around.hasten(); }
    this.around.group.visible = on; if (this.city) this.city.group.visible = !on;
  }

  /** The room as it was built in Blender, with this game's materials on it. */
  _model(model, spec) {
    const low = this.quality === "low"; const probes = this.lighting.probes; const drop = []; this.meshes = []; this.mirrors = 0; model.updateMatrixWorld(true);
    model.traverse((o) => {
      if (!o.isMesh) return;
      const tags = {}; for (let up = o; up && up !== model.parent; up = up.parent) for (const [k, value] of Object.entries(up.userData)) tags[k] ??= value;
      if ((low && Number(tags.fine)) || (/^water_/.test(o.material.name) && !this.materials.library[o.material.name])) { drop.push(o); return; }
      if (o.material.name === "city_sheet" && this.city) { o.material = this.city.sheet(); o.matrixAutoUpdate = false; if (tags.hide) this.hidden.push([o, hiding(String(tags.hide))]); return; }
      const { geometry } = o; const attrs = geometry.attributes; geometry.boundingBox ?? geometry.computeBoundingBox(); if (o.isInstancedMesh) { o.computeBoundingBox(); box.copy(o.boundingBox); } else box.copy(geometry.boundingBox); box.applyMatrix4(o.matrixWorld); const middle = box.getCenter(new Vector3());
      let probeAt = 0; let least = Infinity; probes.forEach((p, i) => { const inside = middle.x >= p.uniforms.uBoxMin.value.x && middle.x <= p.uniforms.uBoxMax.value.x && middle.z >= p.uniforms.uBoxMin.value.z && middle.z <= p.uniforms.uBoxMax.value.z; const d = p.at.distanceToSquared(middle) + (inside ? 0 : 1e6); if (d < least) { least = d; probeAt = i; } });
      const { name } = o.material; const own = this.materials.library[name] ?? {}; const lit = attrs.uv1 && tags.lm != null ? this.lighting.maps.texture(Number(tags.lm)) : null;
      // Whatever is tall gives way when it comes between the eye and the guest, walls as well; not the floor, nor what hangs over everybody.
      const cut = tags.cut != null ? Boolean(Number(tags.cut)) : box.max.y > 1 && box.min.y < 2.4 && !own.glass && name !== "city_glass";
      const floor = Boolean(own.mirror) && box.min.y < 0.05;
      const screen = tags.live ? this._screen(String(tags.live)) : null; const lamp = tags.lamp ? String(tags.lamp) : "";
      o.material = this.materials.get(name, o.material, { lightMap: lit, atlas: tags.lm, cut, color: Boolean(attrs.color), spread: Boolean(attrs._LMST), hollow: Boolean(attrs._ao), probe: probes[probeAt], probeAt, live: null, glow: lamp ? this.lighting.share(lamp) : null, lamp, screen, floor });
      o.userData.lm = tags.lm; o.userData.probe = probeAt; o.userData.gives = tags.gives ?? null; o.receiveShadow = true; o.castShadow = false; o.matrixAutoUpdate = false; o.layers.set(0);
      if (floor) { if (box.max.y < 0.1) o.layers.set(NO_MIRROR); this.mirrors = 1; } else if (tags.mirror != null && !Number(tags.mirror)) o.layers.set(NO_MIRROR);
      if (own.glass || /glass/i.test(name)) { o.renderOrder = 3; o.receiveShadow = false; }
      if (tags.when != null) this.passing.push([o, String(tags.when).split(",").map(Number)]);
      if (tags.hide) this.hidden.push([o, hiding(String(tags.hide))]);
      this.meshes.push(o);
    });
    for (const o of drop) o.visible = false;
    this.still.add(model); if (this.mirrors) this.scene.userData.mirror = true;
  }

  /** Walls, floor, ceiling and what is built in, where they are made of cubes. */
  _cubes(file) {
    this.cubes = new RoomCubes(file, { quality: this.quality, lighting: this.lighting, clear: this.spec.clear }); this.cubes.meshes.forEach((o) => { this.still.add(o); this.meshes.push(o); const { unseen, hide, when } = o.userData; if (unseen) o.layers.set(NO_MIRROR); if (hide) this.hidden.push([o, hiding(hide)]); if (when != null) this.passing.push([o, String(when).split(",").map(Number)]); }); for (const o of this.meshes) if (o.userData.gives) this.cubes.attach(o.userData.gives, o);
    if (this.cubes.mirrors) { this.mirrors = 1; this.scene.userData.mirror = true; }
  }

  /** From now on a polished floor mirrors the room in larger cubes: a third of the triangles, and nobody can tell in the gloss. Until they are there it mirrors the room itself. */
  async _reflect() {
    const [file, light] = await Promise.all([loadCubes(this.mapId, true), this.lighting.plainly()]); if (this.over) return;
    this.reflected = new RoomCubes(file, { quality: this.quality, lighting: this.lighting, light }); for (const o of this.reflected.meshes) { this.still.add(o); this.meshes.push(o); if (o.userData.hide) this.hidden.push([o, hiding(o.userData.hide)]); if (o.userData.when != null) this.passing.push([o, String(o.userData.when).split(",").map(Number)]); }
    this.cubes.pair(this.reflected); this._paint();
  }

  /** Fish and moving light in a basin. */
  _swim(spec) { this.reef = new Reef(spec, { quality: this.quality, probe: this.lighting.probes[0] }); this.scene.add(this.reef.group); this.tickers.push((t) => this.reef.tick(t, Boolean(SHARED.uCalm.value))); }

  /** An aquarium: what swims behind its glass, the light of its waves. */
  _sea(spec) { this.abyss = new Sea(spec, { quality: this.quality, probes: this.lighting.probes }); this.scene.add(this.abyss.group); this.tickers.push((t, dt) => this.abyss.tick(t, dt, Boolean(SHARED.uCalm.value))); return this.abyss.ready; }

  /** A basin with koi. */
  _koi(spec) { const at = probeFor(this.lighting.probes, v.set(...spec.at)); const pond = new Pond(spec, { quality: this.quality, probe: this.lighting.probes[at] }); pond.near = at; this.pond = pond; this.scene.add(pond.group); this.tickers.push((t) => pond.tick(t, Boolean(SHARED.uCalm.value))); }

  /** How high the floor lies at a place: carpets of cubes are a cube thick. */
  _floor(x, z) {
    this._pile ??= (this.cubes?.meshes ?? []).filter((o) => o.name === "cubes-rugs").flatMap(({ geometry: { attributes: { position, normal } } }) => { const out = []; for (let i = 0; i < position.count; i += 4) { if (normal.getY(i) < 0.9) continue; const xs = [0, 1, 2, 3].map((k) => position.getX(i + k)); const zs = [0, 1, 2, 3].map((k) => position.getZ(i + k)); out.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), position.getY(i)]); } return out; });
    for (const [x0, z0, x1, z1, y] of this._pile) if (x > x0 && x < x1 && z > z0 && z < z1) return y; return 0;
  }

  /** The dark where a thing meets the floor, softer and wider than its foot; the polish of the floor goes with it. */
  _grounded() {
    const feet = this.things.feet(); if (!feet.length || this.theme.outdoor) return;
    const map = canvasTexture("thing-shade", 64, 64, (ctx, w, h) => { const picture = ctx.createImageData(w, h); const out = (a, n) => Math.max(0, Math.abs(((a + 0.5) / n) * 2 - 1) - 0.66) / 0.34; for (let b = 0; b < h; b += 1) for (let a = 0; a < w; a += 1) picture.data.set([0, 0, 0, 255 * Math.max(0, 1 - Math.hypot(out(a, w), out(b, h))) ** 1.8], (b * w + a) * 4); ctx.putImageData(picture, 0, 0); }, { repeat: true });
    const flat = new PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2); const mesh = new InstancedMesh(flat, new MeshBasicMaterial({ map, color: 0, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), feet.length);
    const lay = () => { this._laid = this.things.parted; feet.forEach(({ x, z, wide, deep, turn, at }, i) => { place.makeRotationY(turn); place.scale(v.set(wide / 0.66 + 0.14, 1, deep / 0.66 + 0.14).multiplyScalar(this.things.gone(...at, 0.01) ? 0 : 1)); place.setPosition(x, this._floor(x, z) + 0.006, z); mesh.setMatrixAt(i, place); }); mesh.instanceMatrix.needsUpdate = true; }; lay(); this._shade = lay;
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.layers.set(NO_MIRROR); mesh.name = "shade"; mesh.userData.owned = true; mesh.material.userData.owned = true; this.scene.add(mesh);
  }

  /** Furniture, plants and machines made of cubes, each from its own file. */
  async _furnish(list) {
    this.things = new Things(list, { quality: this.quality, probes: this.lighting.probes, materials: this.materials, share: (lamp) => this.lighting.share(lamp), ...this.spec.furnish }); await this.things.ready; if (this.over) return;
    for (const o of this.things.meshes) { if (!Number(o.userData.mirror)) o.layers.set(NO_MIRROR); if (o.userData.hide) this.hidden.push([o, hiding(o.userData.hide)]); this.meshes.push(o); } this.still.add(this.things.group); this._grounded();
  }

  /** Blinking lamps come in a picture of their own, once it is there. */
  _live() {
    const live = this.lighting.live ?? []; if (!live.some(Boolean)) return;
    for (const o of this.meshes) { const map = live[Number(o.userData.lm)]; if (map && o.material.lightMap) { o.material.onBeforeCompile = this._withLive(o.material, map); } }
  }

  _withLive(material, { map, code }) {
    if (material.userData.live) return material.onBeforeCompile; material.userData.live = true; material.defines.ROOM_LIVE = 1; material.needsUpdate = true; const { onBeforeCompile } = material;
    return (shader, renderer) => { onBeforeCompile(shader, renderer); shader.uniforms.tLive = { value: map }; shader.uniforms.uLiveCode = { value: code }; };
  }

  /** A surface the game paints itself: `room.screens[name]` is its texture. Until someone does, it is dark; js/gfx/traced/screens.js knows some by name. */
  _screen(live) {
    const [, name] = /^screen:(.+)$/.exec(live) ?? []; if (!name) return null;
    if (name === "plates") { const { props = [], signs = [] } = this.dressing ?? {}; const doors = props.filter((item) => item.p === "hotelRoomDoor").slice(0, 12).map((item) => item.v.n); const words = [...doors, ...Array(12 - doors.length).fill(""), ...signs.map((sign) => sign.text).slice(-2)]; return { map: canvasTexture(`plates-${words.join("|")}`, ...PLATES, (ctx) => plates(ctx, words)), power: 0.75 }; } this.screens ??= {};
    const map = (this.screens[name] ??= canvasTexture(`screen-${this.mapId}-${name}`, ...screenSize(name), (ctx, a, b) => { ctx.fillStyle = "#05070a"; ctx.fillRect(0, 0, a, b); })); return { map, power: 1.1 };
  }

  /** Cars and buses in the lanes of the old dressing, on a road that may lie lower than the pavement (`road.y`); should their files be missing, the old ones drive on. */
  async _drive({ keep = [], road = { y: 0 }, crossing = null }) {
    const lanes = (this.dressing?.props ?? []).filter((item) => item.p === "stripTraffic"); if (!lanes.length || !keep.includes("stripTraffic")) return;
    const traffic = new Traffic(lanes, { materials: this.materials, probes: this.lighting.probes, quality: this.quality, lamps: this.lighting.share("lamp_streets"), height: road.y, crossing });
    try { await traffic.ready; if (this.over) { traffic.dispose(); return; } this.traffic = traffic; this.scene.add(traffic.group); this.tickers.push((t, dt) => traffic.tick(dt)); } catch (error) { console.warn(error); traffic.dispose(); }
  }

  /** Things of the old dressing that move, until there is a better one. "name:live" keeps only what moves in it, made of cubes: "name:live:0.03" of three centimetres, "name:live:0" smooth as it is: flames. A fourth number is the size on low graphics: "name:live:0.03:0.06". */
  _keep({ keep = [] }) {
    this.living = new Map(keep.filter((name) => name.includes(":live")).map((name) => { const [prop, , fine, plain] = name.split(":"); const size = (this.quality === "low" && plain) || fine; return [prop, size === undefined ? 0.04 : Number(size)]; })); keep = keep.map((name) => name.split(":")[0]);
    if (this.traffic) keep = keep.filter((name) => name !== "stripTraffic");
    if (!keep.length) return; const { dressing } = this; const props = (dressing?.props ?? []).filter((item) => keep.includes(item.p)); const before = this.scene.children.length;
    this.dressing = { ...dressing, props }; const { sconce } = this.theme; this.theme.sconce = null; const { passing } = this; this._props(); this.passing.push(...passing); this.theme.sconce = sconce; this.dressing = dressing; this.kept = this.scene.children.slice(before); for (const o of this.kept) if (o.name.startsWith("birdFlock")) o.traverse((part) => part.layers.set(NO_MIRROR)); this.lights.length = 0;
  }

  _place(prop, places) { const size = this.living?.get(prop.name.split("?")[0]); return super._place(size === undefined ? prop : livingCubes(prop, size), places); }

  /** Water is the game's own: it moves, and people swim in it. */
  _pools() {
    if (!this.theme.water) return; const before = this.scene.children.length; this._water();
    // Its basin and rim are in the model.
    for (const o of this.scene.children.slice(before)) if (o.isMesh && o.material?.isMeshStandardMaterial) o.visible = false;
  }

  /** Fountains: `spouts` of the room are [x, y, z, rise, run, direction in degrees], thrown up and falling into the pools. */
  _spouts({ spouts }) {
    if (!spouts?.length) return; const water = looseWater("spout", spouts.map(([x, y, z, rise, run, way]) => ({ at: [x, y, z], give: [rise, run, (way * Math.PI) / 180] })), this.quality === "low" ? 16 : 40, 0xe4f8ff); water.name = "spouts"; water.layers.set(NO_MIRROR); this.scene.add(water);
  }

  /** The room has a new picture of itself: everything near it shows that. */
  _mirrored(probe) { const at = this.lighting.probes.indexOf(probe); for (const o of this.meshes) if (o.userData.probe === at && o.material.envMap !== probe.texture) { o.material.envMap = probe.texture; o.material.needsUpdate = true; } this.traffic?.reflect(probe.texture, at); if (this.pond?.near === at) this.pond.reflect(probe.texture); this.abyss?.reflect(probe.texture, at); }

  /** Everything the card needs before the first picture; the view calls this behind its fade. */
  prepare(renderer) {
    if (!this.lighting) return; for (const map of this.materials.textures()) renderer.initTexture(map);
    this.lighting.bind(v.set(15, 1.5, 15)); this.city?.hasten(); this.ring?.hasten(); this.lighting.capture(renderer, this.scene, this._unseen(), this.quality === "low" ? 1 : 2); this.scene.environment = this.lighting.near.texture;
  }

  get bearing() { return this.spec?.city?.bearing ?? this.city?.bearing ?? this.theme.bearing ?? PLACES[this.mapId]?.bearing ?? 0; }

  _paint() {
    if (!this.lighting) return; const { hour } = this.light; this.lighting.show(hour, this.bearing); this.city?.show(hour); this.ring?.show(hour); this.around?.show(hour);
    const { sun, mean } = this.lighting; this.sun.color.copy(sun.color); this.sun.intensity = Math.PI;
    // Where two pieces of a floor or wall do not quite meet, the light of the room shows and not the dark behind it. `back` of its camera: how much of it, less where a phone sees past the front edge of a dark ceiling.
    if (!this.theme.outdoor) (this.scene.background ??= new Color()).copy(mean).multiplyScalar(this.spec.camera?.back ?? (this.cubes ? 0.3 : 0.55));
    // Only what is left of the old dressing is lit by these two.
    this.hemi.color.copy(mean); this.hemi.groundColor.copy(mean).multiplyScalar(0.7); this.hemi.intensity = Math.PI * 1.1;
    for (const [group, when] of this.passing) group.visible = when.includes(Math.floor(this.clock * 4));
    this._windows = hour.lamps; this._glow = hour.neon; this.light.at(this.clock); this._openAir();
  }

  _show(clock) { this.clock = clock; this.light.timed = true; this.light.at(clock); this._paint(); }

  /** Where the shadow of a figure falls: away from the sun, or from the brightest lamps round it, which change softly as it walks. */
  _aim(focus, dt = 0.016) {
    const { lighting, sun, shade } = this; const { volume } = lighting; const outside = lighting.sun.share > 0.05 && (this.theme.outdoor || lighting.sun.share > 0.4 * (volume?.at(focus.x, 1.4, focus.z) ?? 1));
    if (outside) w.copy(lighting.sun.dir); else { w.set(0, 1, 0); if (volume) { const level = volume.at(focus.x, 2.2, focus.z, v); if (level > 1e-4) w.addScaledVector(v.setY(Math.max(v.y, 0)), 0.8 / level); } w.y = Math.max(w.y, Math.hypot(w.x, w.z) * 1.5); w.normalize(); }
    if (this._aimed) shade.lerp(w, 1 - Math.exp(-dt * 1.6)).normalize(); else { shade.copy(w); this._aimed = true; }
    ROOM.uShade.value = this.theme.outdoor ? 0.22 : 0.42; seat.copy(focus);
    if (sun.castShadow) { right.crossVectors(UP, shade).normalize(); above.crossVectors(shade, right); const dot = SHADOW / sun.shadow.mapSize.x; const x = seat.dot(right); const y = seat.dot(above); seat.addScaledVector(right, Math.round(x / dot) * dot - x).addScaledVector(above, Math.round(y / dot) * dot - y); }
    sun.position.copy(seat).addScaledVector(shade, 32); sun.target.position.copy(seat); sun.target.updateMatrixWorld();
  }

  /** The dark under the feet of all who stand on the ground: a wide faint one, and one close under each sole. @param {Iterable<{ root: object, foot?: number[], soles?: number[][] }>} people */
  stand(people) {
    let n = 0; for (const person of people) { const { root, foot = [0.17, 0.17], soles } = person; if (!root.visible || n >= CROWD || root.position.y < -0.05) continue; const lift = Math.max(0, 1 - root.position.y * 1.6); if (lift <= 0) continue; place.makeRotationY(root.rotation.y); place.scale(v.set(foot[0] * 4.2 * lift, 1, foot[1] * 4.6 * lift)); const ground = root.position.y + this._floor(root.position.x, root.position.z); place.setPosition(root.position.x, ground + 0.012, root.position.z); this.feet.setMatrixAt(n, place); n += 1;
      for (const [x, up, z, way] of soles ?? []) { const near = 1 - up * 7; if (near <= 0 || n >= CROWD) continue; place.makeRotationY(way); place.scale(v.set(0.25 * near, 1, 0.5 * near)); place.setPosition(x, ground + 0.013, z); this.feet.setMatrixAt(n, place); n += 1; }
    }
    this.feet.count = n; this.feet.instanceMatrix.needsUpdate = true;
  }

  update(dt, t, focus) {
    this._turning?.(dt); if (!this.lighting) return;
    this.now = t; const near = this.lighting.bind(focus); this.scene.environment = near.texture ?? this.scene.environment; SHARED.uGlow.value = this._glow; SHARED.uWindows.value = this._windows; if (this.skied) SHARED.uSheen.value.copy(SKY.uMid.value); SHARED.uRim.value.setRGB(0, 0, 0); SHARED.uPools.value.set(0, 1, 0.5, 1.5);
    this.sea?.update(t, Boolean(SHARED.uCalm.value)); this.surf?.light?.(this); this.city?.tick(t, dt); this.around?.tick(t, dt); this._aim(focus, dt); for (const tick of this.tickers) tick(t, dt);
  }

  /** A street full of people (`crowd` of the room): who stands more than `mirror` metres from the eye is not looked for in the wet pavement, nor is what is smaller than `small`, which throws no shadow of its own either; beyond `shade` metres from the guest the dark under the feet has to do. `lost`: what is held and looks smaller than that (its radius over the way to the eye) is not drawn. */
  _crowd(eye) {
    const { mirror = 14, small = 0.16, shade = 14, lost = 0 } = this.spec.crowd; const guest = SHARED.uFocus.value;
    for (const root of this.figures.children) {
      const { x, z } = root.position; const way = Math.hypot(x - eye.x, z - eye.z); const [near, close] = [way < mirror, Math.hypot(x - guest.x, z - guest.z) < shade];
      root.traverse((o) => { if (!o.isMesh || (o.layers.mask !== 1 && !o.userData.dry)) return; if (!o.isSkinnedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const large = o.isSkinnedMesh || o.geometry.boundingSphere.radius >= small; o.userData.dry = !(near && large); if (!o.isSkinnedMesh && o.geometry.boundingSphere.radius < lost * way) o.layers.disableAll(); else o.layers.set(o.userData.dry ? NO_MIRROR : 0); o.userData.casts ??= o.castShadow; o.castShadow = o.userData.casts && close && large; });
    }
  }

  /** The work the card does between two pictures. */
  draw(renderer, eye, dots) { if (!this.lighting) return; if (this.spec.crowd) this._crowd(eye); this.things?.look(eye, dots); if (this._shade && this._laid !== this.things.parted) this._shade(); this.traffic?.look(eye, dots); this.abyss?.look(eye, dots); this.cubes?.look(eye, dots); for (const [o, far] of this.hidden) o.visible = !far(eye) && !o.userData.gone; this.lighting.tick(renderer, this.now ?? 0, this.scene, this._unseen()); }

  /** Whether something tall stands between the eye and a place: marks over people fade there. */
  hides(eye, x, y, z) { return Boolean(this.things?.hides(eye, x, y, z) || this.cubes?.hides(eye, x, y, z)); }

  /** What a reflection leaves out, and what it has instead. */
  _unseen() { return { hide: [this.figures, this.feet, ...(this.traffic ? [this.traffic.group] : []), ...this.scene.children.filter((o) => o.userData.guest), ...(this.ring ? [this.city.group] : [])], show: this.ring ? [this.ring.group] : [] }; }

  standing() { return (this.meshes ?? []).filter((o) => o.visible && !o.material.transparent); }

  dispose() {
    this.over = true; for (const view of [this.city, this.ring, this.around]) view?.dispose(); this.traffic?.dispose(); this.lighting?.dispose(); this.things?.dispose(); this.cubes?.dispose(); this.reflected?.dispose(); this.reef?.dispose(); this.abyss?.dispose(); this.pond?.dispose(); this.materials?.dispose(); this.feet.geometry.dispose(); this.feet.material.dispose(); this.feet.dispose(); this.sun.shadow?.map?.dispose(); ROOM.uTraced.value = 0;
    for (const o of [...(this.kept ?? []), ...this.scene.children]) if (o.userData.owned) { o.geometry?.dispose(); if (o.material?.userData?.owned) o.material.dispose(); }
    this.still.clear(); SHARED.uGlow.value = 1; SHARED.uWindows.value = 1;
  }
}
