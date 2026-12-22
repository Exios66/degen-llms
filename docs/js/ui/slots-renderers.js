/** Slot screens for both hosts: the floor, and the machine you sit at. */
import { ACTIVITIES, fmtChips } from "../core.js";
import { hasArcadeSlotVoucher } from "../arcade/state.js";
import { buildSlotFloor } from "./slot-floor.js";
import { standUp } from "./slot-play.js";
import { buildSlotScreen } from "./slot-screen.js";
import { liveScreen } from "./table-kit.js";

const LIVE_KEY = "slot-machine";

export function buildSlotsRenderers(ctx) {
  const { el, runtime } = ctx;

  function notice(title, text) {
    return el("div", { className: "panel" }, [
      el("h1", { textContent: title }),
      el("p", { textContent: text }),
      el("div", { className: "action-bar" }, [el("button", { type: "button", className: "btn", textContent: "Back", onclick: () => ctx.goBack() })]),
    ]);
  }

  function renderSlotsMenu() {
    const { minBet } = ACTIVITIES.slots;
    if (ctx.session.wallet.balance < minBet && !hasArcadeSlotVoucher(ctx.session)) {
      return notice("The slot floor", `The cheapest machine takes ${fmtChips(minBet)} a spin. The cashier can sell you chips.`);
    }
    ctx.recordActivityVisitOnce("slots");
    ctx.persist();
    return buildSlotFloor(ctx);
  }

  function leaveMachine() {
    standUp(ctx);
    ctx.persist();
    ctx.popView();
    ctx.render();
  }

  function renderSlotsPlay() {
    if (!runtime.slots.machine) return notice("No machine yet", "Pick a machine on the slot floor first.");
    return liveScreen(runtime, LIVE_KEY, () => buildSlotScreen(ctx, leaveMachine));
  }

  /** Stop reels, features and auto-spin at once. The chips are settled when a spin starts. */
  const clearSlotsSpinTimers = () => runtime.live?.[LIVE_KEY]?.halt();

  return { "slots-menu": renderSlotsMenu, "slots-play": renderSlotsPlay, clearSlotsSpinTimers };
}
