/**
 * The 3D picture of the overworld. The scene owns the game state in tile units;
 * this owns the renderer, the room, the figures and the camera.
 */
import { MathUtils, Plane, Raycaster, Vector2, Vector3 } from "../../../vendor/three.bundle.js";
import { Stage, prefersReducedMotion } from "../../../js/gfx/stage.js";
import { SHARED, loadKitFonts, setTextureScale } from "../../../js/gfx/kit.js";
import { Person } from "../../../js/gfx/people.js";
import { Room } from "./RoomBuilder.js";

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
const MIN_TILES_ACROSS = 8.5;
const v = new Vector3();

export class View3D {
  static async create(root, options) {
    await loadKitFonts();
    return new View3D(root, options);
  }

  constructor(root, { tileSize }) {
    this.tileSize = tileSize;
    this.stage = new Stage(root, { fov: 34, looks: true });
    this.canvas = this.stage.canvas;
    this.people = new Map();
    this.focus = new Vector3();
    this.userZoom = 1;
    this._shake = 0;
    this._ray = new Raycaster();
    this._dist = 16;
    setTextureScale(this.stage.tierName === "low" ? 0.5 : 1);
    this.stage.onTier = () => { if (this._spec) this.load(this._spec); };
    this.stage.onResize = () => this._fit();
  }

  get crowd() { return this.stage.tier.crowd; }

  /** Build a room and swap it in. */
  load(spec) {
    this._spec = spec;
    const old = this.room;
    this.room = new Room({ ...spec, tier: this.stage.tier });
    this.stage.setScene(this.room.scene, this.room.theme.mood);
    for (const person of this.people.values()) this.room.scene.add(person.root);
    old?.dispose();
    this._snap = true;
    this._fit();
  }

  /** The day moves on while you stand there. */
  setPhase(id) {
    if (this._spec) this._spec.phase = id;
    this.room?.setPhase(id, prefersReducedMotion() ? 0 : 6);
  }

  /** @param {Iterable<object>} actors plain records: id, look, x, z, y, facing, speed, pose, object */
  sync(actors, dt, t) {
    const seen = new Set();
    for (const a of actors) {
      if (a.object || !a.look) continue;
      seen.add(a.id);
      let person = this.people.get(a.id);
      if (!person || person.source !== a.look) {
        if (person) person.root.removeFromParent();
        person = new Person(a.look);
        person.source = a.look;
        person.face(a.facing ?? "down", true);
        this.people.set(a.id, person);
        this.room.scene.add(person.root);
      }
      person.root.position.set(a.x, a.y ?? 0, a.z);
      person.root.visible = a.visible !== false;
      person.pose = a.pose ?? "idle";
      person.face(a.facing ?? "down");
      person.update(dt, t, a.speed ?? 0);
    }
    for (const [id, person] of this.people) {
      if (seen.has(id)) continue;
      person.root.removeFromParent();
      this.people.delete(id);
    }
  }

  /** Camera distance that keeps enough of the room in view on any screen shape. */
  _fit() {
    const cam = this.room?.theme.cam ?? { pitch: 50, dist: 15.5, fov: 34 };
    const { camera } = this.stage;
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    const tan = Math.tan(MathUtils.degToRad(cam.fov / 2));
    const across = 2 * cam.dist * tan * camera.aspect;
    this._base = across < MIN_TILES_ACROSS ? (cam.dist * MIN_TILES_ACROSS) / across : cam.dist;
    this._pitch = MathUtils.degToRad(cam.pitch);
    this._tan = tan;
  }

  /** CSS pixels per tile at the player, over the 32px logical tile. */
  get zoom() {
    return this.stage.height / (2 * this._base * this.userZoom * this._tan) / this.tileSize;
  }

  zoomBy(factor) { this.userZoom = MathUtils.clamp(this.userZoom * factor, 0.55, 1.7); }
  shake(amount = 1) { if (!prefersReducedMotion()) this._shake = amount; }
  flash(amount) { this.stage.flash(amount); }
  fade(to, seconds) { this.stage.fadeTo(to, seconds); }

  /** Move the camera and lights and draw. `target` is the player in tiles. */
  frame(target, dt, t) {
    const { camera } = this.stage;
    const goal = this._base * this.userZoom;
    this._dist = this._snap ? goal : MathUtils.damp(this._dist, goal, 7, dt);
    const halfWidth = this._dist * this._tan * camera.aspect;
    // Hold the camera back from the walls so the room, not the void, fills the frame.
    const lo = Math.min(15, halfWidth * 0.86 + 0.6);
    const fx = MathUtils.clamp(target.x, lo, 30 - lo);
    const depth = (this._dist * this._tan) / Math.sin(this._pitch);
    const loZ = Math.min(15, depth * 0.62 + (this.room.theme.cam.top ?? 0));
    const hiZ = Math.max(15, 29.1 - depth * 0.84);
    const fz = MathUtils.clamp(target.z, loZ, hiZ);
    if (this._snap) this.focus.set(fx, 0, fz);
    else {
      this.focus.x = MathUtils.damp(this.focus.x, fx, 6.5, dt);
      this.focus.z = MathUtils.damp(this.focus.z, fz, 6.5, dt);
    }
    this._snap = false;
    this._shake = Math.max(0, this._shake - dt * 3.2);
    const s = this._shake ** 2 * 0.28;
    camera.position.set(
      this.focus.x + Math.sin(t * 61) * s,
      Math.sin(this._pitch) * this._dist + Math.sin(t * 73) * s,
      this.focus.z + Math.cos(this._pitch) * this._dist,
    );
    camera.lookAt(this.focus.x, this.room.theme.cam.look, this.focus.z);
    SHARED.uFocus.value.set(target.x, 0, target.z);
    SHARED.uCut.value = 1;
    this.room.update(dt, t, v.set(target.x, 0, target.z));
    this._finish();
  }

  /** Hand the room's haze, lens and grade to the post-processing. */
  _finish() {
    const { stage, room } = this;
    const { haze, grade, lens, cove } = room.theme;
    stage.air.haze = haze.amount; stage.air.hazeNear = haze.near; stage.air.hazeFar = haze.far;
    if (haze.color != null) stage.air.hazeColor.set(haze.color);
    else if (room.theme.outdoor) stage.air.hazeColor.copy(room.scene.fog.color);
    else stage.air.hazeColor.set(cove ?? 0xffd9a8).multiplyScalar(0.16);
    stage.air.lens = prefersReducedMotion() ? 0 : lens;
    stage.air.focus = stage.camera.position.distanceTo(this.focus);
    if (stage.bloom) { stage.bloom.threshold = room.bloom; stage.bloom.strength = grade.bloom; }
    if (!stage.grade) return;
    const u = stage.grade.uniforms;
    u.uVignette.value = room.vignette; u.uSat.value = grade.sat; u.uContrast.value = grade.contrast;
    u.uShadow.value.set(grade.shadow); u.uLight.value.set(grade.light);
  }

  /** Tile coordinates under a point given in canvas CSS pixels. */
  pick(px, py) {
    const ndc = new Vector2((px / this.stage.width) * 2 - 1, -(py / this.stage.height) * 2 + 1);
    this._ray.setFromCamera(ndc, this.stage.camera);
    const hit = this._ray.ray.intersectPlane(GROUND, new Vector3());
    return hit ? { x: hit.x, z: hit.z } : null;
  }

  /** Canvas CSS position of a point in the room, or null when off screen. */
  project(x, y, z) {
    v.set(x, y, z).project(this.stage.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) return null;
    return { x: ((v.x + 1) / 2) * this.stage.width, y: ((1 - v.y) / 2) * this.stage.height };
  }

  onFrame(fn) { return this.stage.onFrame(fn); }
  start() { this.stage.start(); }
  stop() { this.stage.stop(); }

  destroy() {
    this.room?.dispose();
    this.stage.destroy();
  }
}
