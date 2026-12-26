/** The ride along the Strip: where you are, what is on there, and where the car can go. */
import { fmtChips } from "./core.js";
import { reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import {
  applyDestinationTheme, casinoDisplayName, ensureStripTravel, getCurrentDestination, isAwayFromHome, isLimoUnlocked,
  listLimoDestinations, rideFare, seeSignatureShow, showSeenToday, travelByLimo, unlockLimoService,
} from "./strip-destinations.js";
import { toast } from "./ui/dialogs.js";
import { cityPhoto, stopView } from "./ui/city-scene.js";
import { rideArt, showArt } from "./ui/strip-art.js";
import { getWorldPhase } from "./world-cycle.js";

const RIDE_MS = 2600;

/** @param {object} ctx host context: el, banner, chipLine, statusBanner, showStatus, persist, render, pushView, navigateTo, goBack */
export function buildStripLimoRenderers(ctx) {
  const { el, banner, chipLine, statusBanner, showStatus, persist, render, pushView, navigateTo, goBack } = ctx;
  let rideTimer = null;
  let trip = "";
  /** The view of the stop you are at. Kept while the page is redrawn around it, so that the town is not built again for every button. */
  let kerb = null;

  function menuBtn(number, label, note, onclick, className = "") {
    return el("li", {}, [el("button", { type: "button", className: `menu-btn ${className}`.trim(), onclick }, [
      el("span", { className: "num", textContent: `${number}` }),
      el("span", { className: "choice__label", textContent: label }),
      note ? el("span", { className: "choice__note", textContent: note }) : null,
    ])]);
  }

  function rideMode() {
    const st = ensureStripTravel(ctx.session);
    if (!st.limoUnlocked) return "rideshare";
    if (!st.rideshareUnlocked) return "limo";
    return st.preferredRideMode ?? st.lastRideMode ?? "limo";
  }

  function arrive() {
    clearTimeout(rideTimer);
    rideTimer = null;
    render();
    const { lastFare } = ensureStripTravel(ctx.session);
    toast({ title: `Here we are, ${getCurrentDestination(ctx.session).shortName}`, text: lastFare ? `The ride was ${fmtChips(lastFare)}.` : "The ride home was on the house.", icon: "chip" });
  }

  function ride(dest) {
    const mode = rideMode();
    const from = getCurrentDestination(ctx.session).id;
    const booked = travelByLimo(ctx.session, dest.id, { mode });
    persist();
    if (!booked.ok) {
      sfx("error");
      showStatus(booked.message, "error");
      render();
      return;
    }
    sfx("door");
    if (reducedMotion()) { arrive(); return; }
    trip = rideArt(mode, from, dest.id, getWorldPhase(ctx.session).id);
    rideTimer = setTimeout(arrive, RIDE_MS);
    render();
  }

  function renderRide() {
    const dest = getCurrentDestination(ctx.session);
    return el("div", { className: "resort strip-ride" }, [
      el("div", { className: "strip-hero", role: "img", "aria-label": `On the way to ${dest.shortName}`, innerHTML: trip }),
      el("p", { className: "strip-ride__line", role: "status", textContent: `On the way to ${dest.shortName}.` }),
      el("div", { className: "action-bar" }, [el("button", { type: "button", className: "btn", textContent: "Skip the ride", onclick: arrive })]),
    ]);
  }

  function playShow(pick) {
    const result = seeSignatureShow(ctx.session, pick);
    persist();
    sfx(!result.ok ? "error" : result.won ? "win" : "unlock");
    render();
  }

  /** The one free show each property puts on. */
  function showPanel(dest) {
    const { signature: show } = dest;
    if (!show) return null;
    const last = ensureStripTravel(ctx.session).lastShow;
    const seen = showSeenToday(ctx.session);
    const played = seen && last?.destinationId === dest.id ? last : null;
    const outcome = played ? played.outcome ?? "seen" : null;
    const button = (label, pick, primary) => el("button", { type: "button", className: `btn ${primary ? "primary big" : "strip-pick"}`, "data-pick": pick ?? "", textContent: label, onclick: () => playShow(pick) });
    return el("section", { className: `panel strip-show ${played?.won ? "is-won" : ""}` }, [
      el("div", { className: "strip-show__art", innerHTML: showArt(show.id, outcome) }),
      el("div", { className: "strip-show__body" }, [
        el("h2", { textContent: show.name }),
        el("p", { textContent: played ? played.text : show.text }),
        seen
          ? el("p", { className: "dim", textContent: "One show a day. The next is after dawn." })
          : el("div", { className: "action-bar" }, show.picks ? show.picks.map((pick) => button(pick, pick, false)) : [button("Watch the show", null, true)]),
        show.picks && !seen ? el("p", { className: "dim", textContent: "It costs nothing to pick." }) : null,
      ]),
    ]);
  }

  function modeToggle() {
    const st = ensureStripTravel(ctx.session);
    if (!st.limoUnlocked || !st.rideshareUnlocked) return null;
    const option = (id, label) => el("button", { type: "button", role: "tab", "aria-selected": String(rideMode() === id), textContent: label, onclick: () => { st.preferredRideMode = id; sfx("click"); render(); } });
    return el("div", { className: "tabs strip-mode", role: "tablist", "aria-label": "Kind of car" }, [option("limo", "Black car"), option("rideshare", "Rideshare")]);
  }

  function kerbView(id) {
    if (kerb?.id === id && kerb.view.node.isConnected) return kerb.view;
    kerb = { id, view: stopView(id, ctx.session) };
    return kerb.view;
  }

  function destinationCard(dest, i) {
    const fare = rideFare(ctx.session, dest);
    const short = ctx.session.wallet.balance < fare;
    const extras = [dest.signature?.name, dest.exclusiveSlotIds.length ? `${dest.exclusiveSlotIds.length} slots found nowhere else` : null].filter(Boolean).join(". ");
    return el("li", {}, [el("button", { type: "button", className: `menu-btn strip-dest-card strip-dest-card--${dest.id}`, disabled: short, onclick: () => ride(dest) }, [
      el("span", { className: "strip-dest-art" }, [el("span", { className: `strip-art strip-art--${dest.id}` }, [cityPhoto(`stop-${dest.id}`, ctx.session)])]),
      el("span", { className: "num", textContent: `${i + 1}` }),
      el("span", { className: "strip-dest-name", textContent: dest.limoLabel }),
      el("span", { className: "strip-dest-tag", textContent: dest.tagline }),
      extras ? el("span", { className: "strip-dest-extra", textContent: extras }) : null,
      el("span", { className: "strip-dest-fare", textContent: fare === 0 ? "The ride home is free" : short ? `${fmtChips(fare)}, more than you have on you` : `${fmtChips(fare)} there` }),
    ])]);
  }

  function lockedPanel() {
    return el("section", { className: "panel" }, [
      el("h2", { textContent: "No car yet" }),
      el("p", { textContent: "Ask for the limo on the telephone in your room, or call a rideshare from the contacts on your rewards phone. Either one takes you up the Strip." }),
      el("ul", { className: "menu-list choices" }, [
        menuBtn(1, "The telephone in your room", "Ask for the limo desk", () => pushView("hotel-room-phone")),
        ctx.rewardsPhone ? menuBtn(2, "Your rewards phone", "Call the rideshare driver", () => ctx.rewardsPhone.openConnect("rideshare_driver")) : null,
      ]),
    ]);
  }

  function renderStripLimoDispatch() {
    if (rideTimer) return renderRide();
    const { session } = ctx;
    applyDestinationTheme(session);
    const here = getCurrentDestination(session);
    const away = isAwayFromHome(session);
    const unlocked = isLimoUnlocked(session);
    const destinations = listLimoDestinations(session);
    const view = kerbView(here.id);
    const label = () => (view.away ? "Look back at the doors" : "Turn around");
    return el("div", { className: "resort strip-limo-panel" }, [
      statusBanner(),
      el("header", { className: "strip-hero" }, [
        el("div", { className: "strip-hero__art" }, [view.node]),
        el("div", { className: "strip-hero__words" }, [
          el("p", { textContent: "You are at" }), banner(here.shortName), el("p", { textContent: here.tagline }),
          away ? el("button", { type: "button", className: "btn primary big", textContent: "Walk into the casino", onclick: () => navigateTo("hub") }) : null,
          el("button", { type: "button", className: "btn strip-turn", textContent: label(), onclick: (event) => { sfx("click"); view.turn(); event.currentTarget.textContent = label(); } }),
        ]),
      ]),
      chipLine(),
      showPanel(here),
      unlocked ? el("div", { className: "strip-order" }, [el("h2", { textContent: "Where to?" }), modeToggle()]) : lockedPanel(),
      unlocked ? el("ul", { className: "menu-list strip-dest-list" }, destinations.map(destinationCard)) : null,
      el("ul", { className: "menu-list choices" }, [menuBtn(0, "Back", "", () => goBack(), "back")]),
    ]);
  }

  return { "strip-limo": renderStripLimoDispatch };
}

export {
  applyDestinationTheme, casinoDisplayName, ensureStripTravel, getCurrentDestination, isAwayFromHome, isLimoUnlocked, travelByLimo, unlockLimoService,
};
