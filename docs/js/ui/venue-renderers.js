/** The two rooms behind a rope: the High Limit Salon and the Foundation Room. */
import { fmtChips } from "../core.js";
import { SALON_SPORTS_SCENARIOS, SALON_TABLE_GAMES, clearSalonContext, enterSalonContext } from "../salon-exclusives.js";
import { recordConsumption } from "../intoxication-effects.js";
import { adjustRapport } from "../phone-rapport.js";
import { getEffectiveLifetimeWagered } from "../resort-bridge.js";
import { tierForWagered } from "../rewards.js";
import { tierIndex } from "../rewards-perks.js";
import { FOUNDATION_MIN_REWARDS_TIER_IDX, canEnterFoundationRoom, canEnterHighLimitSalon, highLimitSalonChipMin } from "../venues.js";
import { venueArt } from "./venue-art.js";
import { setArt } from "./venue-sets.js";

export function buildVenueRenderers(ctx) {
  const { el, banner, chipLine, statusBanner, showStatus, pushView, goBack, navigateTo, recordActivityVisitOnce, persist, runtime } = ctx;

  /** A picture button that also answers to its number key. */
  function door({ art, name, text }, number, onclick) {
    return el("button", { type: "button", className: "menu-btn venue-card", onclick }, [
      el("img", { className: "venue-card__art", src: art.includes("-") ? setArt(art) : venueArt(art), alt: "", loading: "lazy" }),
      el("span", { className: "num", textContent: `${number}` }),
      el("span", { className: "venue-card__name", textContent: name }),
      el("span", { className: "venue-card__text", textContent: text }),
    ]);
  }

  const wayOut = (text, onclick) => el("button", { type: "button", className: "menu-btn back rooms__out", onclick }, [el("span", { className: "num", textContent: "0" }), text]);

  function closedDoor(name, art, reason, how) {
    return el("div", { className: "rooms" }, [
      banner(name),
      el("div", { className: "rooms__rope", style: `--art:url("${venueArt(art)}")` }, [
        el("p", { className: "rooms__reason", textContent: reason }),
        el("p", { textContent: how }),
        chipLine(),
        wayOut("Back", () => goBack()),
      ]),
    ]);
  }

  function openTable(game) {
    const tier = enterSalonContext(runtime);
    runtime.salonActivityMin = game.activityMin ?? null;
    if (["roulette", "craps"].includes(game.activityId)) runtime[game.activityId].tier = tier;
    pushView(game.nextView);
  }

  function openSlots() {
    runtime.slots = { ...(runtime.slots ?? {}), salonOnly: true, tier: enterSalonContext(runtime) };
    runtime.salonActivityMin = 250;
    pushView("slots-menu");
  }

  function openSports() {
    enterSalonContext(runtime);
    runtime.salonActivityMin = 500;
    runtime.sportsbook?.loadSalonBoard?.(SALON_SPORTS_SCENARIOS);
    pushView("sportsbook");
  }

  function renderHighLimitSalon() {
    const gate = canEnterHighLimitSalon(ctx.session, runtime.stakeTier);
    if (!gate.ok) {
      return closedDoor("High Limit Salon", "salon", `The salon opens at ${fmtChips(highLimitSalonChipMin(ctx.session))} in chips.`,
        `An offshore High Limit marker counts too. Private tables, three cabinets of its own and a quiet sports desk are waiting.`);
    }
    const tier = enterSalonContext(runtime);
    recordActivityVisitOnce("high_limit_salon");
    const doors = [
      ...SALON_TABLE_GAMES.map((game) => [{ art: game.art, name: game.label, text: game.blurb }, () => openTable(game)]),
      [{ art: "slots", name: "Salon slots", text: "Obsidian Vault, Whale Watch and Chairman Vault stand nowhere else." }, openSlots],
      [{ art: "sportsbook", name: "Salon sports desk", text: "A short private board, written for bigger tickets." }, openSports],
    ];
    return el("div", { className: "rooms" }, [
      banner("High Limit Salon"),
      el("p", { className: "rooms__intro", textContent: `Close the door behind you. You are playing ${tier.name} stakes.` }),
      chipLine(),
      el("div", { className: "card-grid" }, doors.map(([spec, go], i) => door(spec, i + 1, go))),
      wayOut("Leave the salon", () => { clearSalonContext(runtime); goBack(); }),
    ]);
  }

  function talkToHost() {
    if (runtime.hostGreeted) {
      showStatus("Alexandra: \"Still on the list. Go and enjoy the view.\"");
      return;
    }
    runtime.hostGreeted = true;
    adjustRapport(ctx.session, "host_representative", 3);
    showStatus("Alexandra: \"Noted. You are on the list, so don't make me regret it.\"");
    persist?.();
  }

  function orderAtBar() {
    if (ctx.barOverlay) {
      ctx.barOverlay.setSession(ctx.session);
      ctx.barOverlay.open("foundation_room");
      return;
    }
    recordConsumption(ctx.session, "foundation_edible", { source: "foundation_room" });
    showStatus("It arrives on a black napkin. The room goes soft at the edges.");
    persist?.();
  }

  function renderFoundationRoom() {
    const gate = canEnterFoundationRoom(ctx.session);
    if (!gate.ok) {
      const member = tierForWagered(getEffectiveLifetimeWagered(ctx.session));
      return tierIndex(member.id) < FOUNDATION_MIN_REWARDS_TIER_IDX
        ? closedDoor("Foundation Room", "dining", "This lift is for Noir members and above.", `You are ${member.label} for now. Every bet you make counts towards the next level.`)
        : closedDoor("Foundation Room", "dining", "Your card is good, but the host does not know you yet.", "Get to know Alexandra, stay in a suite, ring the Foundation Room from your suite phone, warm up at the bar, or keep a VIP host on retainer.");
    }
    recordActivityVisitOnce("foundation_room");
    return el("div", { className: "rooms" }, [
      statusBanner(),
      banner("Foundation Room"),
      el("p", { className: "rooms__intro", textContent: `High above the Strip, low light, the whole boulevard in the window. ${gate.rewardsTier.label} member. Your host knows you ${gate.hostRapport} out of 100.` }),
      chipLine(),
      el("div", { className: "card-grid" }, [
        door({ art: "dining", name: "A word with Alexandra", text: "Your host keeps the list. Being remembered helps." }, 1, talkToHost),
        door({ art: "bar-foundation_room", name: "The Foundation Room bar", text: "Take a stool and see what is poured up here." }, 2, orderAtBar),
        door({ art: "casino", name: "Down to the casino floor", text: "The lift is quicker than the queue." }, 3, () => navigateTo("casino-floor")),
      ]),
      wayOut("Back", () => goBack()),
    ]);
  }

  return { "high-limit-salon": renderHighLimitSalon, "foundation-room": renderFoundationRoom };
}
