/**
 * The people themselves: who there is (docs/assets/people/cast.json) and their bodies of cubes (docs/assets/people/vox), fetched when somebody is to stand
 * somewhere and shared by all who look the same. The small file comes first, the fine cubes for whoever comes close.
 *
 *   await folk.open();   folk.book            cast.json
 *   await folk.fetch(id, { large })           a Body: shape (figure-vox.js), figure (joints, bones, anchors...)
 *   folk.body(id), folk.here, folk.missing    what is here already, who is, and whose files could not be had
 *   await folk.things()                       what they carry (things.vox), all of it at once
 */
import { Shape, openThings } from "./figure-vox.js";
import { unzip } from "./voxel/vox-file.js";

const HOME = new URL("../../assets/people/", import.meta.url);
/** Bodies kept in memory though nobody wears them, and fine ones likewise. */
const KEPT = 40; const KEPT_LARGE = 24;
/** People of fine cubes in one room at a time, portraits aside. */
const AT_ONCE = 24;

async function fetched(path) { const answer = await fetch(new URL(path, HOME)); if (!answer.ok) throw new Error(`${path}: ${answer.status}`); return answer; }
let read = async (path) => (await fetched(path)).arrayBuffer();
/** Where the files come from, for tests without a browser. */
export const readFrom = (source) => { read = source; };

export class Body {
  constructor(id, who) { this.id = id; this.who = who; this.worn = 0; this.left = 0; this.small = false; this.large = false; this.shape = new Shape(); this.figure = null; }

  /** @param {"small" | "large"} which @param {ArrayBuffer} bytes unpacked @param {object} book cast.json */
  add(which, bytes, book) { if (this[which]) return; this.shape.add(bytes); this[which] = true; if (this.shape.figure) this.figure ??= { ...this.shape.figure, joints: Float32Array.from(this.shape.figure.joints), bones: book.bones, parents: book.parent }; }

  dispose() { this.shape.dispose(); }
}

class Folk {
  constructor() { this.book = null; this.small = false; this.most = 48; this.here = new Map(); this.missing = new Set(); this._due = new Map(); this._opening = null; }

  open() { this._opening ??= (async () => { this.book = JSON.parse(new TextDecoder().decode(await read("cast.json"))); return this.book; })(); this._opening.catch(() => { this._opening = null; }); return this._opening; }

  things() { this._things ??= read("things.vox").then(unzip).then(openThings); this._things.catch(() => { this._things = null; }); return this._things; }

  body(id) { return this.here.get(id) ?? null; }

  /** Whether as many fine people are here or under way as a room may cost. */
  get crowded() { let n = 0; for (const b of this.here.values()) if (b.large && b.worn) n += 1; for (const key of this._due.keys()) if (key.endsWith(":large")) n += 1; return n >= AT_ONCE; }

  /** @param {string} id @param {{ large?: boolean }} [options] @returns {Promise<Body>} with at least the size asked for */
  async fetch(id, { large = false } = {}) {
    const there = this.here.get(id); if (there && (there.large || !large)) { this.here.delete(id); this.here.set(id, there); return there; }
    const key = `${id}:${large ? "large" : "small"}`; let due = this._due.get(key); if (!due) { due = this._load(id, large).finally(() => this._due.delete(key)); this._due.set(key, due); } return due;
  }

  async _load(id, large) {
    const who = this.book.people[id];
    try {
      // The small file says how somebody is built: nobody does without it.
      const [small, fine] = await Promise.all([this.here.get(id)?.small ? null : read(`vox/${id}_s.vox`).then(unzip), large ? read(`vox/${id}.vox`).then(unzip) : null]);
      const body = this.here.get(id) ?? new Body(id, who); const first = small ?? (body.small ? null : await read(`vox/${id}_s.vox`).then(unzip)); if (first) body.add("small", first, this.book); if (fine) body.add("large", fine, this.book); if (!body.figure) throw new Error(`vox/${id}: nobody in it`); this.here.set(id, body); this._tidy(body); return body;
    } catch (error) { if (!this.here.has(id)) this.missing.add(id); throw error; }
  }

  /** Who left longest ago goes first. */
  _tidy(keep) {
    const idle = [...this.here.values()].filter((b) => !b.worn && b !== keep).sort((a, b) => a.left - b.left); let many = this.here.size; let fine = [...this.here.values()].filter((b) => b.large).length;
    for (const b of idle) { if (many <= KEPT && !(b.large && fine > KEPT_LARGE)) continue; b.dispose(); this.here.delete(b.id); many -= 1; if (b.large) fine -= 1; }
  }
}
export const folk = new Folk();
