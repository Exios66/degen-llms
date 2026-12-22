/**
 * The stables behind the track: eight residents to meet, in the yard, out in the
 * pasture or in their stalls. Rename one, brush it, slip it a treat, read its form.
 */
import { webglAvailable } from "../gfx/webgl.js";
import { createHorseSpriteCanvas, getHorseSprite } from "../horse-sprites.js";
import { STYLES } from "../horse_racing.js";
import { ORDINALS } from "../racing-tote.js";
import { sfx } from "../sound.js";
import { cleanHorseName, getResident, giveTreat, GROOM_STROKES, isGroomed, NAME_LIMIT, recordGroom, renameResident, RESIDENTS, residents } from "../stables.js";
import { casinoDisplayName } from "../strip-destinations.js";
import { modalOpen } from "./dialogs.js";
import { el } from "./shell.js";
import { gameTop, liveScreen } from "./table-kit.js";

const MODES = { yard: "Yard", pasture: "Pasture", stalls: "Stalls" };
const TREATS_A_VISIT = 3;
const STROKE = 70;
const titleOf = (session) => `${casinoDisplayName(session).replace(/^The\s+/i, "")} Stables`;

export function stableScreen(ctx, mode) {
  return liveScreen(ctx.runtime, `stables:${mode}`, () => buildStables(ctx, mode));
}

function buildStables(ctx, startMode) {
  const { session } = ctx;
  const live = new AbortController();
  let mode = startMode;
  let chosen = ctx.runtime.stableHorse ?? RESIDENTS[0].id;
  let stage = null;
  let strokes = null;
  let editing = false;
  const treats = {};
  ctx.recordActivityVisitOnce("horse_stables");

  const picture = el("div", { className: "race-view__picture" });
  const tags = el("div", { className: "yard-tags" });
  const caption = el("p", { className: "race-call", role: "status" });
  const meter = el("div", { className: "yard-brush", hidden: "" });
  const view = el("div", { className: "race-view yard-view", "data-state": "yard" }, [picture, el("p", { className: "race-view__loading", textContent: "Opening the barn" }), tags, caption, meter]);
  const tabs = el("div", { className: "tabs", role: "tablist", "aria-label": "Part of the stables" }, Object.entries(MODES).map(([id, label]) => el("button", {
    type: "button", role: "tab", "data-mode": id, textContent: label, onclick: () => { sfx("click"); setMode(id); },
  })));
  const card = el("section", { className: "panel horse-card", "aria-label": "About this horse" });
  const picker = el("div", { className: "yard-picker", role: "group", "aria-label": "Choose a horse" });

  const horse = () => getResident(session, chosen);
  const say = (text) => { caption.textContent = text; };
  const greet = () => say({ yard: "", pasture: "Pick a horse to walk over to.", stalls: "Eight boxes, swept and bedded. Pick a door." }[mode]);

  function setMode(next, close = false) {
    mode = next;
    stopBrushing();
    stage?.show(mode, chosen);
    stage?.lookCloser(close);
    paint();
    greet();
  }

  function choose(id, close = true) {
    chosen = id;
    ctx.runtime.stableHorse = id;
    editing = false;
    sfx("click");
    setMode(mode, mode !== "yard" && close);
    if (mode !== "yard") say(horse().note);
  }

  // ── Looking after them ──────────────────────────────────────────────────
  function startBrushing() {
    if (mode !== "yard") setMode("yard");
    strokes = 0;
    view.classList.add("is-brushing");
    meter.hidden = false;
    stage?.lookCloser(true);
    say(`Draw the brush along ${horse().name}'s coat.`);
    showStrokes();
    paintCard();
    card.querySelector("[data-act=brush]")?.focus({ preventScroll: true });
  }

  function stopBrushing() {
    if (strokes == null) return;
    strokes = null;
    view.classList.remove("is-brushing");
    meter.hidden = true;
    stage?.lookCloser(false);
  }

  function showStrokes() {
    meter.replaceChildren(el("span", { className: "yard-brush__bar", style: `--done:${strokes / GROOM_STROKES}` }), el("span", { textContent: `${strokes} of ${GROOM_STROKES} strokes` }));
  }

  function stroke() {
    if (strokes == null) return;
    strokes += 1;
    sfx("scratch");
    showStrokes();
    if (strokes < GROOM_STROKES) return;
    recordGroom(session, chosen);
    stopBrushing();
    stage?.groomed(chosen, true);
    ctx.persist();
    sfx("win");
    paint();
    say(`${horse().name} gleams. That lasts until this time tomorrow.`);
    card.querySelector("[data-act=groom]")?.focus({ preventScroll: true });
  }

  let last = null;
  let travelled = 0;
  const point = (e) => { const box = picture.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
  view.addEventListener("pointermove", (e) => {
    if (strokes == null || (e.pointerType !== "mouse" && !e.pressure)) return;
    const at = point(e);
    if (last && stage?.brush(...at)) {
      travelled += Math.hypot(at[0] - last[0], at[1] - last[1]);
      if (travelled > STROKE) { travelled = 0; stroke(); }
    }
    last = at;
  });
  view.addEventListener("pointerleave", () => { last = null; });
  view.addEventListener("pointerdown", () => { last = null; });

  function treat() {
    const given = treats[chosen] ?? 0;
    if (given >= TREATS_A_VISIT) { sfx("back"); say(`${horse().name} has had plenty. Save some for the others.`); return; }
    treats[chosen] = given + 1;
    giveTreat(session, chosen);
    ctx.persist();
    if (mode !== "yard") setMode("yard");
    stage?.nod();
    sfx("tick");
    say([`${horse().name} takes it without a thank you.`, `Gone. ${horse().name} is checking your other pocket.`, `${horse().name} would like you to visit more often.`][given]);
    paintCard();
  }

  function rename(text) {
    if (!cleanHorseName(text)) { say("A name needs at least two letters."); sfx("error"); card.querySelector("input")?.focus(); return; }
    editing = false;
    const name = renameResident(session, chosen, text);
    ctx.persist();
    sfx("register");
    paint();
    say(`The brass plate on box ${horse().stall} now reads ${name}. It runs under that name too.`);
    card.querySelector("[data-act=rename]")?.focus({ preventScroll: true });
  }

  // ── The card ────────────────────────────────────────────────────────────
  function nameRow(h) {
    if (!editing) {
      return el("div", { className: "horse-card__name" }, [
        el("h2", { textContent: h.name }),
        el("button", { type: "button", className: "btn small", "data-act": "rename", textContent: "Rename", onclick: () => { editing = true; paintCard(); const field = card.querySelector("input"); field.focus(); field.select(); } }),
      ]);
    }
    const field = el("input", { type: "text", maxlength: String(NAME_LIMIT), value: h.name, "aria-label": "New name", autocomplete: "off", spellcheck: "false" });
    const cancel = () => { editing = false; paintCard(); card.querySelector("[data-act=rename]").focus({ preventScroll: true }); };
    field.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); } });
    return el("form", { className: "horse-card__name", onsubmit: (e) => { e.preventDefault(); rename(field.value); } }, [
      field, el("button", { type: "submit", className: "btn small primary", textContent: "Save" }), el("button", { type: "button", className: "btn small", textContent: "Cancel", onclick: cancel }),
    ]);
  }

  function record(h) {
    if (!h.starts) return "No starts since you arrived";
    const placed = [[h.wins, "win"], [h.seconds, "second"], [h.thirds, "third"]].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n === 1 ? "" : "s"}`);
    return `${h.starts} start${h.starts === 1 ? "" : "s"}${placed.length ? `: ${placed.join(", ")}` : ", still looking for a place"}`;
  }

  function paintCard() {
    const h = horse();
    const entry = ctx.runtime.horseRacing?.card?.entries?.find((e) => e.residentId === h.id);
    const runs = entry && !ctx.runtime.horseRacing.card.results;
    const fact = (label, value) => el("div", {}, [el("dt", { textContent: label }), el("dd", { textContent: value })]);
    const brushing = strokes != null;
    card.replaceChildren(...[
      nameRow(h),
      el("p", { className: "horse-card__sub", textContent: `${getHorseSprite(h.coat).label}, box ${h.stall}${isGroomed(h) ? ". Freshly groomed" : ""}` }),
      el("p", { className: "horse-card__note", textContent: h.note }),
      el("dl", { className: "horse-card__facts" }, [
        fact("Record", record(h)),
        h.last.length ? fact("Last runs", h.last.map((n) => ORDINALS[n]).join(", ")) : null,
        fact("Runs as a", STYLES[h.style].toLowerCase()),
        fact("Breeding", `${h.sire} out of ${h.dam}, ${h.foaled}`),
        fact("Height", h.height),
        fact("Likes", h.likes),
      ].filter(Boolean)),
      runs ? el("p", { className: "horse-card__runs", textContent: `On the next card as number ${entry.number}, morning line ${entry.morningLine}.` }) : null,
      el("div", { className: "horse-card__acts" }, brushing
        ? [el("button", { type: "button", className: "btn primary", "data-act": "brush", textContent: "Brush", onclick: () => { stage?.brushAnywhere(); stroke(); } }), el("button", { type: "button", className: "btn", textContent: "Stop", onclick: () => { stopBrushing(); paintCard(); greet(); } })]
        : [el("button", { type: "button", className: "btn primary", "data-act": "groom", onclick: startBrushing }, ["Groom", el("kbd", { textContent: "G" })]), el("button", { type: "button", className: "btn", "data-act": "treat", onclick: treat }, ["Give a treat", el("kbd", { textContent: "T" })])]),
    ].filter(Boolean));
  }

  function paint() {
    view.dataset.state = mode;
    for (const tab of tabs.children) tab.setAttribute("aria-selected", String(tab.dataset.mode === mode));
    paintCard();
    const all = residents(session);
    picker.replaceChildren(...all.map((h) => el("button", { type: "button", className: "yard-pick", "aria-pressed": String(h.id === chosen), onclick: () => choose(h.id) }, [createHorseSpriteCanvas(h.coat, { size: 92 }), el("span", { textContent: h.name })])));
    tags.replaceChildren(...(mode === "yard" ? [] : all.map((h) => el("button", { type: "button", className: `yard-tag${h.id === chosen ? " is-chosen" : ""}`, "data-id": h.id, tabindex: "-1", textContent: h.name, onclick: () => choose(h.id) }))));
    placeTags();
  }

  /** Name tags ride above the horses. Where two would overlap, the chosen or nearer horse keeps its tag. */
  function placeTags() {
    if (!stage || mode === "yard") return;
    const placed = [];
    const spots = stage.tags().sort((a, b) => (b.id === chosen) - (a.id === chosen) || b.y - a.y);
    const edge = picture.clientWidth - 46;
    for (const { id, x: at, y, seen } of spots) {
      const x = Math.min(edge, Math.max(46, at));
      const tag = tags.querySelector(`[data-id="${id}"]`);
      if (!tag) continue;
      const clear = seen && placed.every(([px, py]) => Math.abs(px - x) > 84 || Math.abs(py - y) > 28);
      tag.hidden = !clear;
      if (!clear) continue;
      placed.push([x, y]);
      tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  let raf = 0;
  const follow = () => { raf = requestAnimationFrame(follow); placeTags(); };

  (async () => {
    if (webglAvailable()) {
      try {
        const { createYardStage } = await import("../gfx/horse-yard-scene.js");
        if (live.signal.aborted) return;
        stage = await createYardStage(picture);
      } catch (error) {
        console.warn("Stables drawn flat:", error.message);
        picture.replaceChildren();
      }
    }
    if (!stage && !live.signal.aborted) {
      const { YardCanvas } = await import("../gfx/horse-yard-2d.js");
      stage = new YardCanvas(picture);
    }
    if (live.signal.aborted) { stage?.dispose(); return; }
    view.querySelector(".race-view__loading").remove();
    stage.setHorses(residents(session).map((h) => ({ id: h.id, coat: h.coat, groomed: isGroomed(h) })));
    stage.show(mode, chosen);
    follow();
  })();

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat || !root.isConnected || modalOpen() || ctx.rewardsPhone?.isOpen?.()) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const act = { g: "groom", t: "treat" }[e.key.toLowerCase()];
    if (step && !e.target.closest?.("[role=tablist]")) choose(RESIDENTS[(RESIDENTS.findIndex((r) => r.id === chosen) + step + RESIDENTS.length) % RESIDENTS.length].id);
    else if (act) card.querySelector(`[data-act=${act}]`)?.click();
    else return;
    e.preventDefault();
  }, { signal: live.signal });

  const root = el("div", { className: "game stable-yard" }, [
    gameTop(titleOf(session), {
      limits: "One or two of these eight run in every race on the house card.",
      extras: [el("button", { type: "button", className: "menu-btn back wd-leave", innerHTML: '<span class="num">0)</span> Leave', onclick: () => ctx.goBack() })],
    }),
    tabs,
    el("div", { className: "yard-room" }, [view, card]),
    picker,
  ]);
  paint();
  greet();
  root.dispose = () => { live.abort(); cancelAnimationFrame(raf); stage?.dispose(); stage = null; };
  return root;
}
