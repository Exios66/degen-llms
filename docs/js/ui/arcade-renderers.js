import { ACTIVITIES, fmtChips } from "../core.js";
import { ArcadeCabinetOverlay, FACTORIES } from "../arcade/ArcadeCabinetOverlay.js";
import { ARCADE_GAMES, REDEEM_OFFERS } from "../arcade/catalog.js";
import { ensureArcade, persistArcade } from "../arcade/state.js";
import { cabinetSvg, prizeSvg, ticketSvg } from "../arcade/ui-art.js";
import { reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { getActivityBranding } from "../strip-destinations.js";
import { iconSvg } from "./icons.js";
import { liveScreen } from "./table-kit.js";

export function buildArcadeRenderers(ctx) {
  const {
    el, showStatus, pushView, popView, goBack,
    render, persist, recordActivityVisitOnce, recordActivityResult,
  } = ctx;
  const { runtime } = ctx;
  let own = null;

  /** The page's cabinet overlay, or one of our own where the host has none (the resort walk). */
  function overlay() {
    if (ctx.arcadeOverlay) return ctx.arcadeOverlay;
    if (!own) {
      const root = el("div", { className: "arcade-overlay", "aria-hidden": "true" });
      document.body.appendChild(root);
      own = new ArcadeCabinetOverlay(root, {
        onPersist: persist,
        onStatus: showStatus,
        onPlayResult: ({ net }) => { runtime.arcade.sessionNet += net; runtime.arcade.plays += 1; },
        onClosed: render,
      });
    }
    return own;
  }

  const tally = () => el("p", { className: "arc-tally" }, [
    el("span", { innerHTML: ticketSvg() }), el("b", { "data-tally": "tickets" }), el("span", { textContent: "tickets" }),
    el("b", { "data-tally": "chips" }), el("span", { textContent: "in chips" }),
  ]);

  function refreshTally(root) {
    root.querySelector('[data-tally="tickets"]').textContent = ensureArcade(ctx.session).tickets.toLocaleString();
    root.querySelector('[data-tally="chips"]').textContent = fmtChips(ctx.session.wallet.balance);
  }

  function leaveAlley() {
    if (runtime.arcade.plays > 0) {
      recordActivityResult("arcade", runtime.arcade.sessionNet, runtime.arcade.plays);
      runtime.arcade.sessionNet = 0;
      runtime.arcade.plays = 0;
      persist();
    }
    goBack();
  }

  const menuButton = (num, label, onclick, back = false) => el("button", {
    type: "button", className: `menu-btn${back ? " back" : ""}`, innerHTML: `<span class="num">${num}</span> ${label}`, onclick,
  });

  function cabinetCard(game, i) {
    const canvas = el("canvas", { className: "arc-cab__screen", "aria-hidden": "true" });
    const card = el("button", {
      type: "button",
      className: "menu-btn arc-cab",
      "data-game": game.id,
      style: `--cab-accent:${game.accent}`,
      onclick: () => { const cabinet = overlay(); cabinet.setSession(ctx.session); cabinet.open(game.id); },
    }, [
      el("span", { className: "arc-cab__body" }, [el("span", { innerHTML: cabinetSvg(game) }), canvas]),
      el("span", { className: "arc-cab__label" }, [
        el("span", { className: "arc-cab__name", innerHTML: `<span class="num">${i + 1}</span> ${game.title}` }),
        el("span", { className: "arc-cab__meta" }, [
          el("span", { textContent: `${game.cost} chips` }),
          el("span", { className: "arc-cab__best" }),
        ]),
      ]),
    ]);
    return { card, canvas, game };
  }

  function buildAlley() {
    const brand = getActivityBranding(ctx.session, "arcade", ACTIVITIES.arcade.name);
    const cabinets = ARCADE_GAMES.map(cabinetCard);
    const shelf = el("div", { className: "arc-shelf" });
    const root = el("div", { className: "panel arc" }, [
      el("div", { className: "arc__head" }, [
        el("div", { className: "banner" }, [el("h1", { textContent: brand.name === "Arcade" ? "Arcade Alley" : brand.name }), el("p", { className: "dim", textContent: `${brand.blurb} Play well and up to half your chips come back too.` })]),
        tally(),
      ]),
      el("div", { className: "arc-row" }, cabinets.map((c) => c.card)),
      shelf,
      el("div", { className: "arc__foot" }, [
        menuButton(5, "Prize counter", () => pushView("arcade-redeem")),
        menuButton(0, "Leave the arcade", leaveAlley, true),
      ]),
    ]);

    const demos = [];
    const startDemos = () => {
      for (const { canvas, game } of cabinets) {
        const spec = { canvas, runner: null };
        const make = () => {
          spec.runner?.stop();
          spec.runner = FACTORIES[game.id](canvas, { onEnded: make }, { auto: true, listen: false, countdown: 0, slow: 2, seed: 11 });
          if (reducedMotion()) spec.runner.still(); else spec.runner.start();
        };
        make();
        demos.push(spec);
      }
    };
    const opening = requestAnimationFrame(startDemos);

    root.update = () => {
      refreshTally(root);
      const state = ensureArcade(ctx.session);
      for (const { card, game } of cabinets) {
        const best = state.highScores[game.id];
        card.querySelector(".arc-cab__best").textContent = best ? `Best ${best.toLocaleString()}` : "Not played yet";
      }
      const won = REDEEM_OFFERS.filter((offer) => offer.keepsake && state.flags[offer.flag]);
      shelf.hidden = !won.length;
      shelf.replaceChildren(el("span", { textContent: "Your shelf" }), ...won.map((offer) => el("span", { className: "arc-shelf__item", role: "img", "aria-label": offer.label, title: offer.label, innerHTML: prizeSvg(offer) })));
    };
    root.dispose = () => {
      cancelAnimationFrame(opening);
      for (const { runner } of demos) runner.stop();
      const cabinet = ctx.arcadeOverlay ?? own;
      if (cabinet?.active) cabinet.close();
      own?.root.remove();
      own = null;
    };
    return root;
  }

  function renderArcadeMenu() {
    const { minBet } = ACTIVITIES.arcade;
    if (ctx.session.wallet.balance < minBet && !runtime.arcade.plays && !ensureArcade(ctx.session).tickets) {
      return el("div", { className: "panel arc" }, [
        el("div", { className: "banner" }, [el("h1", { textContent: "Arcade Alley" })]),
        el("p", { textContent: `The cheapest cabinet takes ${minBet} chips. Come back when you have a few.` }),
        menuButton(0, "Leave the arcade", goBack, true),
      ]);
    }
    recordActivityVisitOnce("arcade");
    persist();
    return liveScreen(runtime, "arcade-menu", buildAlley);
  }

  function redeem(offer) {
    const state = ensureArcade(ctx.session);
    const result = state.redeem(offer.id, ctx.session);
    if (!result.ok) { showStatus(result.message, "error"); return; }
    if (result.chips > 0) ctx.session.wallet.credit(result.chips, "arcade", `Prize counter: ${offer.label}`);
    persistArcade(ctx.session, state);
    persist();
    sfx(offer.keepsake ? "unlock" : "chip");
    showStatus(result.message, "success");
    render();
  }

  function renderArcadeRedeem() {
    const state = ensureArcade(ctx.session);
    const prize = (offer) => {
      const owned = offer.kind === "flag" && state.flags[offer.flag];
      const short = offer.costTickets - state.tickets;
      return el("div", { className: `arc-prize${owned ? " is-owned" : ""}` }, [
        el("span", { innerHTML: prizeSvg(offer) }),
        el("h3", { textContent: offer.label }),
        el("p", { className: "dim", textContent: offer.text }),
        el("button", {
          type: "button",
          className: "btn primary",
          "data-offer": offer.id,
          "aria-label": `${offer.label}, ${offer.costTickets} tickets`,
          disabled: owned || short > 0,
          onclick: () => redeem(offer),
        }, owned ? [el("span", { innerHTML: iconSvg("star") }), offer.keepsake ? "On your shelf" : "Claimed"] : [el("span", { innerHTML: ticketSvg() }), String(offer.costTickets)]),
        el("small", { textContent: owned || short <= 0 ? "" : `${short} to go` }),
      ]);
    };
    const root = el("div", { className: "panel arc" }, [
      el("div", { className: "arc__head" }, [
        el("div", { className: "banner" }, [el("h1", { textContent: "Prize counter" }), el("p", { className: "dim", textContent: "Every cabinet pays tickets. The better the run, the longer the strip." })]),
        tally(),
      ]),
      el("h2", { textContent: "Keepsakes" }),
      el("div", { className: "arc-prizes" }, REDEEM_OFFERS.filter((o) => o.keepsake).map(prize)),
      el("h2", { textContent: "To spend in the resort" }),
      el("div", { className: "arc-prizes" }, REDEEM_OFFERS.filter((o) => !o.keepsake).map(prize)),
      el("div", { className: "arc__foot" }, [menuButton(0, "Back to the cabinets", () => { popView(); render(); }, true)]),
    ]);
    refreshTally(root);
    return root;
  }

  return {
    "arcade-menu": renderArcadeMenu,
    "arcade-redeem": renderArcadeRedeem,
  };
}
