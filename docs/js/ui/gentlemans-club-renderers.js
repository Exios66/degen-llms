/** The Velvet Ledger's rooms: the floor, the stage, the people, the games and your page in the ledger. */
import { fmtChips } from "../core.js";
import {
  CLUB_ACTS, CLUB_BAR, CLUB_ENCOUNTERS, CLUB_MINIGAMES, CLUB_NAME, CLUB_SECRETS, CLUB_TAGLINE, RAIN_TIERS,
  canEnterGentlemansClub, clubSummary, ensureClub, makeItRain, markClubVisit, runClubEncounter,
} from "../gentlemans-club.js";
import { reducedMotion } from "../settings.js";
import { sfx } from "../sound.js";
import { getWorldCycleState } from "../world-cycle.js";
import { barBack, barCounter } from "./bar-art.js";
import { choices, outcomeNote, paintCast, speaker } from "./resort-kit.js";
import { celebrate, liveScreen } from "./table-kit.js";
import { stageAndSide } from "./venue-overlay.js";
import { venueArt } from "./venue-art.js";
import { announceSecrets, bottleMemory, feltFlip, tipCascade } from "./velvet-games.js";
import { notesInTheAir, stageScene, velvetScene } from "./velvet-art.js";

const GAMES = { tip_cascade: tipCascade, bottle_memory: bottleMemory, felt_flip: feltFlip };
const NOTES_FOR = { drizzle: 14, shower: 30, storm: 55, monsoon: 90 };

/** @param {object} ctx host context */
export function buildGentlemansClubRenderers(ctx) {
  const { pushView, goBack, navigateTo, persist, render, el, banner, chipLine, statusBanner, recordActivityVisit } = ctx;
  const localRuntime = {};

  function session() {
    return ctx.session;
  }

  /** What outlives a redraw: the last result, whether this visit is counted, and where the show has got to. */
  function memory() {
    const runtime = ctx.runtime ?? localRuntime;
    runtime.velvet ??= { result: null, rain: null, seated: false, line: 0, encounter: null };
    return runtime.velvet;
  }

  const heading = (title, line) => el("header", { className: "place-head" }, [banner(title), line ? el("p", { textContent: line }) : null]);
  const screen = (title, line, body) => el("div", { className: "resort velvet" }, [statusBanner(), heading(title, line), chipLine(), ...body]);
  const tonight = () => CLUB_ACTS[getWorldCycleState(session()).dayIndex % CLUB_ACTS.length];
  const toClub = { label: "Back to the club", run: () => navigateTo("gentlemans-club") };

  function door(number, { name, text, note, art, run }) {
    return el("li", {}, [el("button", { type: "button", className: "menu-btn bar-card", style: "--glow:#ff5fa0", onclick: () => { sfx("step"); run(); } }, [
      el("span", { className: "bar-card__art", innerHTML: art }),
      el("span", { className: "bar-card__name" }, [el("span", { className: "num", textContent: `${number})` }), el("span", { textContent: name })]),
      el("span", { className: "bar-card__text", textContent: text }),
      el("span", { className: "bar-card__price", textContent: note }),
    ])]);
  }
  const backRow = (label, run) => el("ul", { className: "menu-list" }, [el("li", {}, [el("button", { type: "button", className: "menu-btn back", onclick: run }, [el("span", { className: "num", textContent: "0)" }), el("span", { textContent: label })])])]);

  function openBar() {
    if (!ctx.barOverlay) { pushView("gentlemans-club-bar"); return; }
    ctx.barOverlay.setSession(session());
    ctx.barOverlay.open("velvet_ledger");
  }

  /* The floor */

  function closedRope(gate) {
    const share = Math.min(100, Math.round((gate.wagered / gate.needed) * 100));
    return screen(CLUB_NAME, CLUB_TAGLINE, [
      el("figure", { className: "velvet-photo" }, [el("img", { src: venueArt("club"), alt: "The curtained stage, seen from the rope" })]),
      el("p", { textContent: gate.reason }),
      gate.wagered < gate.needed ? el("div", { className: "venue-progress" }, [
        el("div", { className: "meter", style: `--v:${share}%` }, [el("i")]), el("p", { textContent: `${fmtChips(gate.wagered)} of ${fmtChips(gate.needed)} played toward Gold.` }),
      ]) : null,
      backRow("Back", () => goBack()),
    ]);
  }

  function renderFloor() {
    const gate = canEnterGentlemansClub(session());
    if (!gate.ok) return closedRope(gate);
    const state = memory();
    if (!state.seated) {
      state.seated = true;
      markClubVisit(session());
      recordActivityVisit?.("gentlemans_club");
      persist?.();
    }
    Object.assign(state, { result: null, rain: null, encounter: null });
    const sum = clubSummary(session());
    const act = tonight();
    const met = sum.encounters;
    return el("div", { className: "resort velvet" }, [
      statusBanner(),
      el("section", { className: "resort-hero velvet-hero" }, [
        el("img", { src: venueArt("club"), alt: "" }),
        el("div", {}, [
          banner(CLUB_NAME), el("p", { textContent: CLUB_TAGLINE }),
          el("p", { className: "velvet-hero__act" }, [el("span", { textContent: "On stage tonight" }), el("strong", { textContent: act.name }), el("span", { textContent: act.kind })]),
          el("button", { type: "button", className: "btn primary", textContent: "Watch the show", onclick: () => { sfx("step"); pushView("gentlemans-club-stage"); } }),
        ]),
      ]),
      chipLine(),
      el("ul", { className: "bar-list velvet-floor menu-list" }, [
        door(1, { name: "Make it rain", text: "Tip the band, the bar and the coat check, all at once.", note: `From ${fmtChips(RAIN_TIERS[0].amount)}`, art: velvetScene("rain"), run: () => pushView("gentlemans-club-rain") }),
        door(2, { name: "Talk to someone", text: "Four people run this room. Each knows something.", note: met ? `Met ${met} of ${CLUB_ENCOUNTERS.length}` : "Nobody has met you yet", art: velvetScene("people"), run: () => pushView("gentlemans-club-encounters") }),
        door(3, { name: "The Ledger Bar", text: "The deepest shelf in the building. Blair does the climbing.", note: `${CLUB_BAR.length} drinks, from ${fmtChips(CLUB_BAR[0].price)}`, art: barBack("velvet_ledger") + barCounter("velvet_ledger"), run: openBar }),
        door(4, { name: "Games", text: "A steady hand, a good memory, and one card.", note: `From ${fmtChips(Math.min(...CLUB_MINIGAMES.map((game) => game.ante)))}`, art: velvetScene("games"), run: () => pushView("gentlemans-club-minigames") }),
        door(5, { name: "Your page in the ledger", text: "Everything the club has written down about you.", note: `${sum.eggs} of ${Object.keys(CLUB_SECRETS).length} secrets found`, art: velvetScene("ledger"), run: () => pushView("gentlemans-club-ledger") }),
      ]),
      backRow("Leave the club", () => { state.seated = false; goBack(); }),
    ]);
  }

  /* The stage */

  function renderStage() {
    const act = tonight();
    const state = memory();
    const line = act.lines[state.line % act.lines.length];
    const last = (state.line + 1) % act.lines.length === 0;
    return screen(act.name, `${act.kind}, tonight at ${CLUB_NAME}.`, [
      stageAndSide([el("figure", { className: "velvet-photo", innerHTML: stageScene(act.id) })], [
        el("p", { className: "velvet-line", role: "status", textContent: line }),
        choices([{ label: last ? "Applaud, and stay for the second set" : "Stay for the next one", run: () => { state.line += 1; sfx(last ? "win" : "click"); render(); } }], toClub),
      ]),
    ]);
  }

  /* Make it rain */

  function renderRain() {
    const state = memory();
    const falling = state.rain && !reducedMotion() ? el("div", { className: "velvet-notes", "aria-hidden": "true", innerHTML: notesInTheAir(NOTES_FOR[state.rain], ensureClub(session()).rainCount) }) : null;
    state.rain = null;
    return screen("Make it rain", "It all goes to the people who keep this place running. Sometimes the room throws a little back.", [
      stageAndSide([el("figure", { className: "velvet-photo" }, [el("img", { src: venueArt("club"), alt: "The stage, with the house lights low" }), falling])], [
        el("div", { className: "log-area velvet-result" }, [outcomeNote(state.result, "The band is watching you reach for your pocket.")]),
        choices(RAIN_TIERS.map((tier) => ({
          label: tier.label, price: fmtChips(tier.amount), disabled: session().wallet.balance < tier.amount,
          note: `${Math.round(tier.tipChance * 100)}% chance of ${fmtChips(tier.tipBack[0])} to ${fmtChips(tier.tipBack[1])} back`,
          run: () => {
            const result = makeItRain(session(), tier.id);
            state.result = { ok: result.ok, title: result.ok ? tier.label : null, message: result.message };
            if (result.ok) {
              state.rain = tier.id;
              sfx("chips");
              if (result.tipBack) celebrate("small");
              announceSecrets(result);
            } else sfx("error");
            persist?.();
            render();
          },
        })), toClub),
      ]),
    ]);
  }

  function renderBar() {
    const gate = canEnterGentlemansClub(session());
    return screen("The Ledger Bar", "The deepest shelf in the building.", [
      el("figure", { className: "velvet-photo", innerHTML: barBack("velvet_ledger") + barCounter("velvet_ledger") }),
      gate.ok ? null : el("p", { textContent: gate.reason }),
      choices([{ label: "Take a stool", disabled: !gate.ok || !ctx.barOverlay, run: openBar }], { label: "Back", run: () => goBack() }),
    ]);
  }

  /* People */

  function renderPeople() {
    memory().encounter = null;
    const met = ensureClub(session()).encounters;
    return screen("Talk to someone", "Four people run this room.", [
      el("ul", { className: "velvet-people menu-list" }, CLUB_ENCOUNTERS.map((person, i) => {
        const face = el("canvas", { width: "220", height: "220", "aria-hidden": "true" });
        paintCast(face, person.cast, { frame: "face" });
        return el("li", {}, [el("button", { type: "button", className: "menu-btn velvet-person", onclick: () => { sfx("step"); pushView("gentlemans-club-encounter", { encounterId: person.id }); } }, [
          face, el("span", { className: "bar-card__name" }, [el("span", { className: "num", textContent: `${i + 1})` }), el("span", { textContent: person.name })]),
          el("span", { className: "bar-card__price", textContent: person.role }), el("span", { className: "bar-card__text", textContent: person.blurb }),
          met.includes(person.id) ? el("span", { className: "velvet-person__met", textContent: "You have met" }) : null,
        ])]);
      })),
      choices([], toClub),
    ]);
  }

  function renderPerson({ encounterId }) {
    const person = CLUB_ENCOUNTERS.find((entry) => entry.id === encounterId);
    if (!person) return screen("Gone home", "They have finished for the night.", [choices([], toClub)]);
    const state = memory();
    if (state.encounter !== encounterId) Object.assign(state, { encounter: encounterId, result: null });
    const club = ensureClub(session());
    const portrait = el("canvas", { className: "velvet-portrait", width: "520", height: "520", "aria-hidden": "true" });
    paintCast(portrait, person.cast, { frame: "bust" });
    return screen(person.name, `${person.role}. ${person.blurb}`, [
      stageAndSide([el("figure", { className: "velvet-photo" }, [el("img", { src: venueArt("club"), alt: "" }), portrait])], [
        el("div", { className: "log-area velvet-result" }, [outcomeNote(state.result, `${person.name} looks up.`)]),
        choices(person.choices.map((choice, i) => {
          const waiting = choice.requiresRain && club.rainCount < choice.requiresRain;
          return {
            label: choice.label, price: choice.cost ? fmtChips(choice.cost) : null, disabled: waiting || session().wallet.balance < choice.cost,
            note: waiting ? "Make it rain once first" : choice.minigame ? `Opens the game, ${fmtChips(CLUB_MINIGAMES.find((game) => game.id === choice.minigame).ante)} to play` : null,
            run: () => {
              const result = runClubEncounter(session(), encounterId, i);
              persist?.();
              if (result.ok && result.minigame) { sfx("click"); pushView("gentlemans-club-minigame", { gameId: result.minigame }); return; }
              state.result = result;
              sfx(!result.ok ? "error" : choice.cost ? "chips" : "click");
              announceSecrets(result);
              render();
            },
          };
        }), { label: "Leave them to it", run: () => navigateTo("gentlemans-club-encounters") }),
      ]),
    ]);
  }

  /* Games */

  function renderGames() {
    const art = { tip_cascade: velvetScene("games"), bottle_memory: barBack("velvet_ledger") + barCounter("velvet_ledger"), felt_flip: velvetScene("people") };
    return screen("Games at the club", "Small tables, quiet stakes.", [
      el("ul", { className: "bar-list velvet-tables menu-list" }, CLUB_MINIGAMES.map((game, i) => door(i + 1, { name: game.name, text: game.blurb, note: `${fmtChips(game.ante)} to play`, art: art[game.id], run: () => pushView("gentlemans-club-minigame", { gameId: game.id }) }))),
      choices([], toClub),
    ]);
  }

  function renderGame({ gameId }) {
    if (!GAMES[gameId]) return screen("No such game", "That table is not set up tonight.", [choices([], toClub)]);
    return liveScreen(ctx.runtime ?? localRuntime, `velvet-${gameId}`, () => GAMES[gameId](ctx));
  }

  /* The ledger */

  function renderLedger() {
    const club = ensureClub(session());
    const sum = clubSummary(session());
    const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    return screen("Your page in the ledger", `${count(sum.visits, "visit", "visits")}, ${count(sum.drinks, "drink", "drinks")}, ${count(sum.minigamesPlayed, "game", "games")}, and ${fmtChips(sum.totalRained)} tipped to the room.`, [
      speaker("club_hostess_viva", "Viva", sum.eggs ? "I keep it in pencil. Except for the good parts." : "It is a short page. Give it time."),
      el("ul", { className: "velvet-secrets" }, Object.entries(CLUB_SECRETS).map(([id, secret]) => {
        const found = club.eggs.includes(id);
        return el("li", { className: found ? "" : "is-hidden" }, [el("h2", { textContent: found ? secret.title : "Still blank" }), el("p", { textContent: found ? secret.text : secret.hint })]);
      })),
      choices([], toClub),
    ]);
  }

  return {
    "gentlemans-club": renderFloor,
    "gentlemans-club-stage": renderStage,
    "gentlemans-club-rain": renderRain,
    "gentlemans-club-bar": renderBar,
    "gentlemans-club-encounters": renderPeople,
    "gentlemans-club-encounter": renderPerson,
    "gentlemans-club-minigames": renderGames,
    "gentlemans-club-minigame": renderGame,
    "gentlemans-club-ledger": renderLedger,
  };
}
