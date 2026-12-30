/** Slot screens for both hosts: the floor, and the machine you sit at. */
import { ACTIVITIES } from "../core.js";
import { hasArcadeSlotVoucher } from "../arcade/state.js";
import { buildSlotFloor } from "./slot-floor.js";
import { standUp } from "./slot-play.js";
import { buildSlotScreen } from "./slot-screen.js";
import { liveScreen } from "./table-kit.js";

const LIVE_KEY = "slot-machine";

export function buildSlotsRenderers(ctx) {
  const { runtime } = ctx;

  function renderSlotsMenu() {
    if (ctx.session.wallet.balance >= ACTIVITIES.slots.minBet || hasArcadeSlotVoucher(ctx.session)) {
      ctx.recordActivityVisitOnce("slots");
      ctx.persist();
    }
    return buildSlotFloor(ctx);
  }

  function leaveMachine() {
    standUp(ctx);
    ctx.persist();
    ctx.popView();
    ctx.render();
  }

  function renderSlotsPlay() {
    if (!runtime.slots.machine) return renderSlotsMenu();
    return liveScreen(runtime, LIVE_KEY, () => buildSlotScreen(ctx, leaveMachine));
  }

  /** Stop reels, features and auto-spin at once. The chips are settled when a spin starts. */
  const clearSlotsSpinTimers = () => runtime.live?.[LIVE_KEY]?.halt();

  return { "slots-menu": renderSlotsMenu, "slots-play": renderSlotsPlay, clearSlotsSpinTimers };
}
