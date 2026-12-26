/**
 * Joints for whoever bends a figure by hand: `person.armL.rotation.x -= 0.4` after `update()`. They speak the old rig's language, in which a body stands
 * straight with its arms hanging down, and only what has been touched since the figure moved goes to the bones. A figure nobody bends has none.
 * Things may be added to them (a glove to an arm); they go along.
 */
import { Object3D, Quaternion, Vector3 } from "../../vendor/three.bundle.js";
import { turn, unturn } from "./figure-frame.js";

/** Handle, the bone it turns, the handle it hangs on, and the bone its limb runs to, which hangs straight down in the old stance. */
const JOINTS = [
  ["torso", "top", null, null], ["head", "head", "torso", null], ["armL", "armL", "torso", "foreL"], ["foreL", "foreL", "armL", "handL"], ["armR", "armR", "torso", "foreR"], ["foreR", "foreR", "armR", "handR"],
  ["legL", "thighL", null, "shinL"], ["shinL", "shinL", "legL", "footL"], ["footL", "footL", "shinL", null], ["legR", "thighR", null, "shinR"], ["shinR", "shinR", "legR", "footR"], ["footR", "footR", "shinR", null],
];
/** How much of a bend of the back each bone takes. */
const BACK = [["spine", 0.3], ["chest", 0.65], ["top", 1]];
const DOWN = new Vector3(0, -1, 0); const v = new Vector3(); const a = new Quaternion(); const b = new Quaternion(); const NONE = [0, 0, 0, 1];

export class Handles {
  /** @param {object} person gets `armL`, `torso` and so on @param {import("./figure-frame.js").Frame} frame @param {string[]} names of the bones */
  constructor(person, frame, names) {
    this.person = person; this.frame = frame; this.names = names; this.now = new Float32Array(names.length * 4);
    this.list = JOINTS.map(([name, bone, on]) => { const o = person[name]; return { name, bone: names.indexOf(bone), on: JOINTS.findIndex(([n]) => n === on), o, hang: new Float32Array(NONE), was: new Quaternion(), old: new Float32Array(4), fresh: new Float32Array(4) }; });
    this.back = BACK.map(([bone, share]) => [names.indexOf(bone), share]); this.neck = names.indexOf("neck"); this.fit();
  }

  /** How each limb lies in the stance the body was modelled in, against hanging straight down. */
  fit() {
    const { joints: j } = this.frame; if (!j) return;
    JOINTS.forEach(([, bone, , end], i) => { if (!end) return; const p = this.names.indexOf(bone) * 3; const e = this.names.indexOf(end) * 3; a.setFromUnitVectors(v.set(j[e] - j[p], j[e + 1] - j[p + 1], j[e + 2] - j[p + 2]).normalize(), DOWN); a.toArray(this.list[i].hang); });
  }

  /** Set every handle to what the figure is doing now. */
  read() {
    const { frame, list } = this; frame.solve(); const { way, at } = frame;
    for (const h of list) {
      // The way the limb lies in the old language: bone = old * hang.
      const { hang } = h; const back = [-hang[0], -hang[1], -hang[2], hang[3]]; turn(h.old, 0, way, h.bone * 4, back, 0);
      if (h.on < 0) h.o.quaternion.fromArray(h.old); else { unturn(h.fresh, 0, list[h.on].old, 0, h.old, 0); h.o.quaternion.fromArray(h.fresh); }
      h.was.copy(h.o.quaternion);
      if (h.o.children.length) { h.o.matrix.compose(v.fromArray(at, h.bone * 3), a.fromArray(h.old), h.o.scale); h.o.matrixWorldNeedsUpdate = true; }
    }
  }

  /** Put what has been bent since `read` into the bones. */
  write() {
    const { frame, list } = this; if (!list.some((h) => Math.abs(h.o.quaternion.dot(h.was)) < 0.9999995)) return;
    const { q, parents, n } = frame; frame.solve(); const { way } = frame; const fixed = new Map();
    for (const h of list) { if (h.on < 0) h.o.quaternion.toArray(h.fresh); else { h.o.quaternion.toArray(this.now, 0); turn(h.fresh, 0, list[h.on].fresh, 0, this.now, 0); } }
    const torso = list[0]; const lean = [0, 0, 0, 1]; turn(lean, 0, torso.fresh, 0, [-torso.old[0], -torso.old[1], -torso.old[2], torso.old[3]], 0); b.fromArray(lean);
    for (const [bone, share] of this.back) { a.identity().slerp(b, share); const out = [0, 0, 0, 1]; turn(out, 0, a.toArray(), 0, way, bone * 4); fixed.set(bone, out); }
    for (const h of list) if (h !== torso) { const out = [0, 0, 0, 1]; turn(out, 0, h.fresh, 0, h.hang, 0); fixed.set(h.bone, out); }
    // The neck goes half the way of the head.
    const head = list[1]; const nod = [0, 0, 0, 1]; unturn(nod, 0, lean, 0, head.fresh, 0); const old = [0, 0, 0, 1]; turn(old, 0, nod, 0, [-head.old[0], -head.old[1], -head.old[2], head.old[3]], 0); a.identity().slerp(b.fromArray(old), 0.45); const neck = [0, 0, 0, 1]; turn(neck, 0, a.toArray(), 0, way, this.neck * 4); const all = [0, 0, 0, 1]; turn(all, 0, lean, 0, neck, 0); fixed.set(this.neck, all);
    const { now } = this;
    for (let i = 0; i < n; i += 1) {
      const p = parents[i]; const to = fixed.get(i);
      if (to) { now.set(to, i * 4); if (p < 0) q.set(to, i * 4); else unturn(q, i * 4, now, p * 4, now, i * 4); } else if (p < 0) now.set(q.subarray(i * 4, i * 4 + 4), i * 4); else turn(now, i * 4, now, p * 4, q, i * 4);
    }
    for (const h of list) if (h.o.children.length) { frame.solve(); h.o.matrix.compose(v.fromArray(frame.at, h.bone * 3), a.fromArray(h.fresh), h.o.scale); h.o.matrixWorldNeedsUpdate = true; }
  }
}

/** The joints themselves, there from the first moment, before the bones are. */
export function joints() {
  const out = {}; for (const [name] of JOINTS) { const o = new Object3D(); o.name = name; o.matrixAutoUpdate = false; if (name.startsWith("arm")) o.rotation.order = "XZY"; out[name] = o; }
  return out;
}
export const JOINT_NAMES = JOINTS.map(([name]) => name);
