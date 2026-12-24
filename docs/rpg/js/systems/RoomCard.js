/** The title card a room introduces itself with: full on a first visit, a line after that. */
import { el } from "../../../js/ui/shell.js";
import { ROOM_VOICES } from "../data/room-voices.js";

const SHOWN_MS = { first: 4600, again: 2300 };
const LEAVE_MS = 450;
/** How long a first visit's card has the middle of the screen. */
export const FIRST_CARD_MS = SHOWN_MS.first + LEAVE_MS;

export class RoomCard {
  /** @param {HTMLElement | null} root @param {(text: string) => string} [words] has the last say on what a room says of itself */
  constructor(root, words = (text) => text) { this.root = root; this.words = words; }

  /** @param {{ id: string, name: string, wing?: string, hour?: string, first?: boolean, found?: number, total?: number }} room */
  show({ id, name, wing, hour, first = false, found = 0, total = 0 }) {
    const { root } = this;
    if (!root) return;
    // The hour may turn while a new room is still introducing itself.
    if (!first && id === this._introducing) return;
    this._introducing = first ? id : null;
    clearTimeout(this._timer);
    const flavour = first ? ROOM_VOICES[id]?.flavour : null;
    const where = [wing, hour].filter(Boolean).join(" · ");
    root.className = `room-card ${first ? "room-card--first" : "room-card--again"}`;
    root.replaceChildren(...[
      first && where ? el("p", { className: "room-card__where", textContent: where }) : null,
      el("p", { className: "room-card__name", textContent: name }),
      !first && where ? el("p", { className: "room-card__where", textContent: where }) : null,
      flavour ? el("p", { className: "room-card__flavour", textContent: this.words(flavour) }) : null,
      first && total ? el("p", { className: "room-card__count", textContent: `${found} of ${total} places found` }) : null,
    ].filter(Boolean));
    root.hidden = true;
    // A new room can take a moment to draw the first time. The card waits for it: its time counts from the second frame.
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => { this._frame = requestAnimationFrame(() => this._enter(first ? SHOWN_MS.first : SHOWN_MS.again)); });
  }

  _enter(shown) {
    const { root } = this;
    root.hidden = false;
    root.classList.add("is-in");
    this._timer = setTimeout(() => {
      this._introducing = null;
      root.classList.replace("is-in", "is-out");
      this._timer = setTimeout(() => { root.hidden = true; }, LEAVE_MS);
    }, shown);
  }
}
