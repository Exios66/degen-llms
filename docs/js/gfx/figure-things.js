/**
 * What somebody has on or in their hand beyond their own clothes: souvenirs, boxing gloves, a drink, a suitcase, a wheelchair. The cubes come from docs/assets/people/things.vox and are
 * joined to the body (`with` in figure-vox.js), so that whoever carries something is still one draw. Hats, glasses and jewellery belong to the figures themselves (scripts/realism/voxel/figures).
 * Sums only; openThings() of figure-vox.js first.
 *
 *   const list = thingsOf(look, carry, seed)      [{ name, colour }], worn things first
 *   hang(list, figure)                            where figure-rig.js puts each: [{ slot, on, rest }]
 */
import { Matrix4, Quaternion, Vector3 } from "../../vendor/three.bundle.js";
import { calm, lightOf } from "./casting.js";
import { isThing } from "./figure-vox.js";

const DYES = { suitcase: 0x2a4a55, bag: 0x6b4021, shopping: 0xe9e2d2, towel: 0xf2efe8, balloon: 0xc8283c, phone: 0x2a3036, badge: 0xe2ac4a, lanyard: 0x2f7d44, wristband: 0x2fb6e0 };
const LUGGAGE = [0x23474b, 0x8a2f2a, 0x20242c, 0xb9bcc0, 0x7a6a50, 0x2f4a7a, 0xc79a3a, 0x5a2a4a]; const PURSES = [0x6b4021, 0x17171b, 0x8c2230, 0xc9a77a, 0x28415a, 0xe8e0d0];
const SOUVENIRS = new Set(["badge", "lanyard", "wristband"]);
const some = (x) => x !== undefined && x !== null;
const NOTHING = [];

export function thingsOf(look, carry, seed) {
  const list = []; const put = (name, hex) => { if (isThing(name)) list.push({ name, colour: calm(lightOf(hex)) }); };
  if (SOUVENIRS.has(look.worn)) put(look.worn, look.wornColor ?? DYES[look.worn]);
  if (some(look.gloves)) for (const side of ["L", "R"]) put(`glove${side}`, look.gloves);
  if (carry) put(carry, look.carryColor ?? (carry === "suitcase" ? LUGGAGE[seed % LUGGAGE.length] : carry === "bag" ? look.bagColor ?? PURSES[(seed >> 3) % PURSES.length] : carry === "towel" ? (seed % 3 ? DYES.towel : look.accent) : carry === "chair" ? look.accent : DYES[carry]) ?? 0x8a8478);
  return list.length ? list : NOTHING;
}

const m = new Matrix4(); const p = new Vector3(); const q = new Quaternion(); const s = new Vector3(1, 1, 1); const a = new Vector3(); const b = new Vector3();
const numbers = () => Float32Array.from(m.elements);
const TURNED = Float32Array.from(new Matrix4().makeRotationY(Math.PI).elements); const SAME = Float32Array.from(new Matrix4().elements);

export function hang(list, figure) {
  const { anchors, joints, bones } = figure;
  return list.flatMap(({ name }) => {
    const slot = `+${name}`;
    if (name === "badge") return { slot, on: "mid", rest: (m.compose(p.fromArray(anchors.breast.at), q.setFromUnitVectors(a.set(0, 0, 1), b.fromArray(anchors.breast.normal).normalize()), s.set(1, 1, 1)), numbers()) };
    if (name === "lanyard") return { slot, on: "mid", rest: (m.compose(p.fromArray(anchors.sternum.at), q.identity(), s.set(1, 1, 1)), numbers()) };
    if (name === "wristband") { const { at, way, r } = anchors.wrist; const k = r / 0.034; return { slot, on: "foreL", rest: (m.compose(p.fromArray(at), q.setFromUnitVectors(b.set(0, 1, 0), a.fromArray(way)), s.set(k, 1, k)), numbers()) }; }
    if (name.startsWith("glove")) return { slot, on: "wrist", bone: `hand${name.slice(5)}`, rest: gloved(joints, bones, name.slice(5)) };
    if (name === "chair") return [{ slot, on: "floor", rest: SAME }, { slot: "+wheelL", on: "floor", wheel: 1, rest: SAME }, { slot: "+wheelR", on: "floor", wheel: -1, rest: TURNED }];
    return { slot, on: "hand", rest: SAME };
  });
}

/** A boxing glove lies round the closed hand: y up the arm, z to where the fingers close, in the space of the body as it was modelled. */
function gloved(joints, bones, side) {
  const spot = (name) => new Vector3().fromArray(joints, bones.indexOf(name + side) * 3); const wrist = spot("hand"); const up = wrist.clone().sub(spot("middle1")).normalize(); const front = new Vector3(0, 0, 1); front.addScaledVector(up, -front.dot(up)).normalize();
  m.makeBasis(new Vector3().crossVectors(up, front), up, front).setPosition(wrist); return numbers();
}
