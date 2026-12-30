/** Gamepad buttons as named presses, polled once a frame. */
const BUTTONS = { 0: "a", 1: "b", 2: "x", 3: "y", 4: "lb", 5: "rb", 6: "lt", 7: "rt", 9: "start", 12: "up", 13: "down", 14: "left", 15: "right" };

export class Gamepad {
  constructor() {
    this.down = new Set();
    this.axis = 0;
  }

  /** @returns {{ pressed: string[], released: string[] }} what changed since the last poll */
  poll() {
    const pad = [...(globalThis.navigator?.getGamepads?.() ?? [])].find(Boolean);
    const now = new Set();
    this.axis = 0;
    if (pad) {
      pad.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.4) && BUTTONS[i]) now.add(BUTTONS[i]); });
      const [x = 0, y = 0] = pad.axes;
      if (Math.abs(x) > 0.22) this.axis = x;
      if (x < -0.55) now.add("left");
      if (x > 0.55) now.add("right");
      if (y < -0.55) now.add("up");
      if (y > 0.55) now.add("down");
    }
    const pressed = [...now].filter((b) => !this.down.has(b));
    const released = [...this.down].filter((b) => !now.has(b));
    this.down = now;
    return { pressed, released };
  }
}
