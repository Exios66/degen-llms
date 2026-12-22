/** Links the pool's view names to the pool overlay, which draws all of them. */
import { getPoolSummary } from "./pool-complex.js";

const VIEW_TO_ZONE = {
  "pool-complex": "hub",
  "pool-wave": "wave_pool",
  "pool-hot-tubs": "hot_tubs",
  "pool-cabanas": "cabanas",
  "pool-reef": "shark_reef",
  "pool-beach-club": "beach_club",
  "pool-rave": "beach_rave",
  "pool-events": "events",
};

/** @param {object} ctx host context */
export function buildPoolRenderers(ctx) {
  const { goBack, el, banner, chipLine } = ctx;

  function openOverlay(zoneId) {
    if (typeof ctx.openPoolComplexVisual === "function") {
      ctx.openPoolComplexVisual(zoneId, { returnView: "hotel-lobby" });
      return;
    }
    const overlay = ctx.ensurePoolOverlay();
    if (overlay.active) return;
    overlay.setSession(ctx.session);
    overlay.returnView = "hotel-lobby";
    overlay.open(zoneId);
  }

  /** What stands behind the overlay, and what is left here once it closes. */
  const gateway = (zoneId) => () => {
    openOverlay(zoneId);
    return el("div", { className: "resort" }, [
      el("div", { className: "place-head" }, [banner("Mandalay Beach"), el("p", { textContent: getPoolSummary(ctx.session) })]),
      chipLine(),
      el("ul", { className: "menu-list choices" }, [
        el("li", {}, [el("button", { type: "button", className: "menu-btn", innerHTML: '<span class="num">1)</span> Go to the pool deck', onclick: () => openOverlay(zoneId) })]),
        el("li", {}, [el("button", { type: "button", className: "menu-btn back", innerHTML: '<span class="num">0)</span> Back', onclick: () => goBack() })]),
      ]),
    ]);
  };

  return Object.fromEntries(Object.entries(VIEW_TO_ZONE).map(([view, zone]) => [view, gateway(zone)]));
}
