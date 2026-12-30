/**
 * Small talk overheard on the way past: a guest near the player says a line in
 * a speech bubble, and sometimes a neighbour answers. Decoration only, so it is
 * hidden from screen readers and stands down for conversations and menus.
 */
import { seeded } from "../../../js/gfx/hash.js";
import { el } from "../../../js/ui/shell.js";
import { ROOM_VOICES } from "../data/room-voices.js";

const EARSHOT = 7;
const PAIR_REACH = 3.6;
/** How often two guests standing together make a conversation of it. */
const PAIR_SHARE = 0.45;
const MAX_BUBBLES = 2;
const FIRST_WAIT = 5.5;
const GAP = [7, 13];
/** A guest who stays has heard the room: each line said makes the next wait this much longer, up to a point. */
const SETTLE = 0.12;
const SETTLED = 14;
const REPLY_AFTER = 1.7;
/** Keep clear of the status bar above and the screen's edges. */
const MARGIN = { top: 74, side: 10 };
/** People at work are busy, and these lines belong to guests. */
const WORKING = new Set(["serve", "deal", "guard", "sweep", "tray"]);
const UNIFORM = new Set(["dealer", "valet", "concierge"]);

/** A line may carry the hours it suits: { say, when }. */
const said = (line) => line.say ?? line;

const readingTime = (text) => 2.2 + text.length * 0.05;

export class Chatter {
  /** @param {HTMLElement} root */
  constructor(root) {
    this.root = el("div", { className: "chatter", "aria-hidden": "true" });
    root.appendChild(this.root);
    this.bubbles = [];
    this.bags = new Map();
    this.order = new Map();
    this.rand = seeded(Date.now() % 2147483647);
    this.enter(null);
  }

  enter(mapId) {
    this.clear();
    this.mapId = mapId;
    this.voices = ROOM_VOICES[mapId] ?? null;
    this.wait = FIRST_WAIT;
    this.said = 0;
  }

  clear() {
    this.reply = null;
    for (const bubble of this.bubbles) this._drop(bubble);
    this.bubbles = [];
  }

  destroy() { this.clear(); this.root.remove(); }

  /** A line for one voice, or for two. Each comes round once, in a new order, before any is heard again, and the half heard last waits longest. */
  _draw(pair) {
    const key = `${this.mapId}:${pair}`;
    if (!this.bags.get(key)?.length) {
      const bag = this.voices.lines.filter((line) => Array.isArray(said(line)) === pair && (this.hour == null || !line.when || line.when.includes(this.hour)));
      for (let i = bag.length - 1; i > 0; i -= 1) {
        const k = Math.floor(this.rand() * (i + 1));
        [bag[i], bag[k]] = [bag[k], bag[i]];
      }
      // Lines are taken from the end, so what was heard last stood at the front.
      const recent = new Set(this.order.get(key)?.slice(0, Math.ceil(bag.length / 2)));
      bag.sort((a, b) => recent.has(b) - recent.has(a));
      this.order.set(key, [...bag]);
      this.bags.set(key, bag);
    }
    const line = this.bags.get(key).pop();
    return line && said(line);
  }

  /** Guests in earshot whose head is on screen, away from anyone with a name plate. */
  _speakers(scene) {
    const { x: px, y: py } = scene.player;
    const x = px / scene.tileSize;
    const z = py / scene.tileSize;
    const staff = scene.currentNpcs.map((npc) => scene.actors.get(npc.id)).filter(Boolean);
    const near = [...scene.actors.values()].filter((a) => a.guest && a.visible !== false && !WORKING.has(a.pose) && !UNIFORM.has(a.look?.outfit)
      && Math.hypot(a.x - x, a.z - z) < EARSHOT && !staff.some((s) => Math.hypot(s.x - a.x, s.z - a.z) < 1.3) && this._head(scene, a));
    if (near.length || !this.voices.spots) return near;
    return this.voices.spots.map(({ at }) => ({ spot: true, x: at[0], y: at[1], z: at[2] })).filter((a) => this._head(scene, a));
  }

  _head(scene, a) {
    const height = a.spot ? 0 : (a.pose === "sit" ? 1.32 : 1.74) * (scene.view.tall ?? 1) * (a.look?.height ?? 1);
    const at = scene.view.project(a.x, (a.y ?? 0) + height, a.z);
    const { width, height: tall } = this.box;
    return at && at.x > 70 && at.x < width - 70 && at.y > MARGIN.top + 60 && at.y < tall - 40 ? at : null;
  }

  update(scene, dt) {
    if (!this.voices) return;
    // A new hour has other things to say. What was heard last still waits longest.
    if (scene.dayPhase?.id !== this.hour) { this.hour = scene.dayPhase?.id; this.bags.clear(); }
    // Notices and conversations own the lower part of the screen.
    if (scene._blocked() || scene.dialogue?.isActive?.()) {
      if (this.bubbles.length || this.reply) this.clear();
      this.wait = Math.max(this.wait, 2.5);
      return;
    }
    // The view already knows its size; asking the page would cost a layout every frame.
    this.box = scene.view.stage ?? scene.view;
    if (this.reply && (this.reply.in -= dt) <= 0) {
      const { actor, text } = this.reply;
      this.reply = null;
      if (this._head(scene, actor)) this._say(actor, text);
    }
    this.wait -= dt;
    if (this.wait <= 0 && !this.bubbles.length && !this.reply) this._start(scene);
    this._layout(scene, dt);
  }

  _start(scene) {
    this.wait = (GAP[0] + this.rand() * (GAP[1] - GAP[0])) * (1 + SETTLE * Math.min(this.said, SETTLED));
    const near = this._speakers(scene);
    if (!near.length) { this.wait = 1.5; return; }
    this.said += 1;
    const answers = (a) => near.find((other) => other !== a && (a.spot || Math.hypot(a.x - other.x, a.z - other.z) < PAIR_REACH));
    const company = near.filter(answers);
    const line = this._draw(company.length > 0 && this.rand() < PAIR_SHARE) ?? this._draw(false);
    const crowd = Array.isArray(line) ? company : near;
    const first = crowd[Math.floor(this.rand() * crowd.length)];
    if (!Array.isArray(line)) { this._say(first, line); return; }
    const second = answers(first);
    // The first bubble waits to be answered, and both leave together.
    this._say(first, line[0], Math.max(0, REPLY_AFTER + readingTime(line[1]) - readingTime(line[0])));
    this.reply = { actor: second, text: line[1], in: REPLY_AFTER };
  }

  _say(actor, text, extra = 0) {
    if (this.bubbles.length >= MAX_BUBBLES) this._drop(this.bubbles.shift());
    const node = el("div", { className: "bubble" }, [el("p", { textContent: text })]);
    this.root.appendChild(node);
    this.bubbles.push({ actor, node, left: readingTime(text) + extra, w: node.offsetWidth, h: node.offsetHeight });
    // Someone standing about uses their hands while they talk.
    if (!actor.spot && actor.pose === "idle" && !actor.path) { actor.pose = "talk"; actor.talking = true; }
  }

  _drop({ actor, node }) {
    if (actor.talking) { actor.pose = "idle"; actor.talking = false; }
    node.classList.add("is-gone");
    setTimeout(() => node.remove(), 260);
  }

  _layout(scene, dt) {
    const placed = [];
    this.bubbles = this.bubbles.filter((b) => {
      b.left -= dt;
      const head = b.left > 0 ? this._head(scene, b.actor) : null;
      if (!head) { this._drop(b); return false; }
      placed.push({ b, head, x: head.x, y: head.y - 12 });
      return true;
    });
    if (placed.length === 2) {
      // Side by side each bubble leans outward, and its tail still points home.
      const [l, r] = placed.sort((p, q) => p.x - q.x);
      const need = (l.b.w + r.b.w) / 2 + 10 - (r.x - l.x);
      if (need > 0 && Math.abs(l.y - r.y) < Math.max(l.b.h, r.b.h) + 12) { l.x -= need / 2; r.x += need / 2; }
    }
    for (const { b, head, x, y } of placed) {
      const half = b.w / 2;
      const cx = Math.min(this.box.width - half - MARGIN.side, Math.max(half + MARGIN.side, x));
      const cy = Math.max(MARGIN.top + b.h, y);
      const tail = Math.min(half - 18, Math.max(18 - half, head.x - cx));
      b.node.style.transform = `translate3d(${(cx - half).toFixed(1)}px, ${(cy - b.h).toFixed(1)}px, 0)`;
      b.node.style.setProperty("--tail", `${(half + tail).toFixed(1)}px`);
    }
  }
}
