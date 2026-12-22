/**
 * An arena event as you watch it: the ring, who is riding, the judges' marks or
 * the clock, and the leader board as it fills. One view serves both sports.
 */
import { dressageClips, dressageStandings, jumpingClips, jumpingStandings, COURSE } from "./arena-plan.js";
import { JUDGES } from "./equestrian.js";
import { webglAvailable } from "./gfx/webgl.js";
import { pace, reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import { el } from "./ui/shell.js";

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const numberBadge = (number) => el("span", { className: "saddlecloth saddlecloth--arena", textContent: String(number) });

export function createArenaView(kind) {
  const jumping = kind === "jumping";
  const picture = el("div", { className: "race-view__picture" });
  const loading = el("p", { className: "race-view__loading", textContent: "Warming up" });
  const rider = el("div", { className: "arena-rider" });
  const order = el("ol", { className: "race-order arena-order", "aria-label": "Leader board" });
  const panel = el("div", { className: jumping ? "arena-clock" : "arena-marks" });
  const call = el("p", { className: "race-call", role: "status", "aria-live": "polite" });
  const map = el("div", { className: "race-map arena-map", "aria-hidden": "true" });
  const speed = el("button", { type: "button", className: "btn btn--quiet race-speed" });
  const skipRider = el("button", { type: "button", className: "btn btn--quiet" }, ["Next rider"]);
  const skip = el("button", { type: "button", className: "btn btn--quiet race-skip" }, ["To the results"]);
  const controls = el("div", { className: "race-controls", hidden: "" }, [speed, skipRider, skip]);
  const root = el("div", { className: `race-view race-view--${kind}`, "data-state": "parade" }, [picture, loading, rider, order, map, panel, call, controls]);

  let stage = null;
  let closed = false;
  let card = null;
  let winner = null;
  let raf = 0;
  let rate = 1;
  const setRate = (value) => { rate = value; speed.textContent = `${value}× speed`; speed.setAttribute("aria-label", `Playing at ${value} times speed. Change speed`); };
  setRate(1);
  speed.onclick = () => setRate(rate === 1 ? 2 : rate === 2 ? 4 : 1);

  const ready = (async () => {
    if (webglAvailable()) {
      try {
        const { createArenaStage } = await import("./gfx/horse-arena-scene.js");
        if (closed) return;
        stage = await createArenaStage(picture, kind);
      } catch (error) {
        console.warn("Arena drawn flat:", error.message);
        picture.replaceChildren();
      }
    }
    if (!stage && !closed) {
      const { ArenaCanvas } = await import("./gfx/horse-arena-2d.js");
      stage = new ArenaCanvas(picture, kind);
    }
    if (closed) { stage?.dispose(); return; }
    loading.remove();
    if (card) show();
  })();

  function show() {
    stage.setCard(card);
    if (winner != null) stage.showWinner(winner);
  }

  const find = (number) => card.entries.find((e) => e.number === number);

  function setOrder(numbers, backed, scoreOf) {
    order.replaceChildren(...numbers.map((n) => el("li", { className: backed.has(n) ? "is-backed" : "" }, [numberBadge(n), el("span", { textContent: find(n).horse }), el("em", { textContent: scoreOf(n) })])));
  }

  const roundOf = (n) => card.results.find((r) => r.entryNumber === n);
  const jumpScore = (again) => (n) => { const r = roundOf(n); return again.has(n) && r.jumpOff ? `${r.jumpOff.faults} / ${r.jumpOff.timeSeconds.toFixed(2)}` : r.faults ? String(r.faults) : "Clear"; };
  const testScore = (n) => `${card.scores[n].percent.toFixed(3)}%`;

  /** The course seen from above, with fallen fences marked. */
  function drawMap(clip) {
    if (!jumping) return;
    const down = new Set(clip ? [...clip.down] : []);
    map.innerHTML = `<svg viewBox="-37 -22 74 44"><rect class="race-map__track" x="-36" y="-21" width="72" height="42" rx="2"/>${COURSE.map(([x, z, turn], i) => `<g transform="translate(${x} ${z}) rotate(${turn})" class="${down.has(i) ? "is-down" : ""}${clip?.fence === i ? " is-now" : ""}"><rect x="-0.6" y="-2.6" width="1.2" height="5.2"/><text transform="rotate(${-turn})" y="1.4" x="${Math.abs(Math.cos((turn * Math.PI) / 180)) > 0.5 ? 2.8 : 0}">${i + 1}</text></g>`).join("")}</svg>`;
  }

  const announce = (clip) => {
    rider.replaceChildren(numberBadge(clip.entry.number), el("div", {}, [el("strong", { textContent: clip.entry.horse }), el("span", { textContent: clip.round === 2 ? `${clip.entry.rider}, jump-off` : clip.entry.rider })]));
  };

  root.replay = true;
  root.setCard = (next) => {
    card = next;
    winner = null;
    root.dataset.state = "parade";
    call.textContent = "";
    drawMap(null);
    if (stage) show();
  };
  root.look = (number) => { if (root.dataset.state === "parade") stage?.focus(card.entries.findIndex((e) => e.number === number)); };
  root.showResult = (done) => {
    winner = done.entries.findIndex((e) => e.number === (jumping ? done.results[0].entryNumber : done.results[0]));
    root.dataset.state = "result";
    stage?.showWinner(winner);
  };

  /** Judges' marks for one movement, turned over one by one. */
  function marksPanel(clip) {
    const cells = JUDGES.map((j) => el("li", {}, [el("span", { textContent: j }), el("strong", { textContent: "" })]));
    const percent = el("p", { className: "arena-percent" }, [el("span", { textContent: "So far" }), el("strong", { textContent: "" })]);
    panel.replaceChildren(el("p", { className: "arena-marks__name", textContent: clip.name }), el("ul", {}, cells), percent);
    let shown = 0;
    return (u) => {
      const due = u > 0.55 ? Math.min(5, Math.floor((u - 0.55) / 0.045) + 1) : 0;
      while (shown < due) { cells[shown].lastElementChild.textContent = clip.marks[JUDGES[shown]].toFixed(1); cells[shown].classList.add("is-in"); shown += 1; sfx("tick"); }
      if (shown === 5 && !percent.lastElementChild.textContent) {
        percent.firstElementChild.textContent = clip.final ? "Final score" : "So far";
        percent.lastElementChild.textContent = `${(clip.final ? clip.total : clip.percent).toFixed(clip.final ? 3 : 2)}%`;
        percent.classList.toggle("is-final", clip.final);
      }
    };
  }

  /** Clock, fence and faults for one jump. */
  function clockPanel(clip) {
    const time = el("strong"); const faults = el("strong");
    panel.replaceChildren(
      el("p", {}, [el("span", { textContent: clip.round === 2 ? "Jump-off" : `Fence ${clip.fence + 1}` }), el("strong", { textContent: clip.round === 2 ? `Fence ${clip.fence + 1}` : `of ${COURSE.length}` })]),
      el("p", {}, [el("span", { textContent: "Time" }), time]),
      el("p", {}, [el("span", { textContent: "Faults" }), faults]),
    );
    let told = false;
    const hit = clip.outcome === "refusal" ? 0.42 : 0.53;
    faults.textContent = String(clip.before);
    return (u) => {
      const drift = clip.clock + (u - 0.5) * clip.seconds;
      time.textContent = (clip.final && u > 0.86 ? clip.total : Math.max(0, clip.final ? Math.min(clip.total, drift) : drift)).toFixed(clip.final && u > 0.86 ? 2 : 1);
      if (!told && u > hit) {
        told = true;
        panel.classList.toggle("is-fault", clip.outcome !== "clear");
        if (clip.outcome === "down") { sfx("gate"); call.textContent = `Rail down at fence ${clip.fence + 1}. Four faults`; }
        else if (clip.outcome === "refusal") { sfx("error"); call.textContent = `A stop at fence ${clip.fence + 1}. Four faults and time lost`; }
      }
      if (told) faults.textContent = String(clip.final && u < 0.86 ? clip.before + (clip.outcome === "clear" ? 0 : 4) : clip.faults);
    };
  }

  const verdict = (clip, place) => {
    const where = place === 0 ? "takes the lead" : `goes ${["", "second", "third", "fourth", "fifth", "sixth"][place]}`;
    if (!jumping) return `${clip.entry.horse} scores ${clip.total.toFixed(3)}% and ${where}`;
    const r = roundOf(clip.entry.number);
    if (clip.round === 2) return `${clip.entry.horse}: ${plural(r.jumpOff.faults, "fault")} in ${r.jumpOff.timeSeconds.toFixed(2)} seconds, ${where}`;
    if (!r.faults) return `${clip.entry.horse} jumps clear${r.jumpOff ? " and earns a place in the jump-off" : ""}`;
    return `${clip.entry.horse} finishes on ${plural(r.faults, "fault")}${r.timeFaults ? `, ${r.timeFaults} of them for time` : ""} and ${where}`;
  };

  root.run = async (event, backed, follow) => {
    await ready;
    if (closed) return;
    card = event;
    winner = null;
    root.dataset.state = "race";
    controls.hidden = false;
    order.replaceChildren();
    const clips = jumping ? jumpingClips(card, backed) : dressageClips(card, backed);
    const gone = new Set(); const goneAgain = new Set();
    let stop = false; let jumpTo = null;
    skip.onclick = () => { stop = true; };
    skipRider.onclick = () => { jumpTo = true; };
    const settle = (clip) => {
      (clip.round === 2 ? goneAgain : gone).add(clip.entry.number);
      const standing = jumping ? jumpingStandings(card, gone, goneAgain) : dressageStandings(card, gone);
      setOrder(standing, backed, jumping ? jumpScore(goneAgain) : testScore);
      follow(standing, { clear: new Set(jumping ? [...gone].filter((n) => roundOf(n).faults === 0) : []) });
      call.textContent = verdict(clip, standing.indexOf(clip.entry.number));
    };
    if (reducedMotion()) { clips.filter((c) => c.final).forEach(settle); stop = true; }
    for (let i = 0; i < clips.length && !stop && !closed; i++) {
      const clip = clips[i];
      if (clip.first) { announce(clip); call.textContent = clip.round === 2 ? `Against the clock: ${clip.entry.rider}` : `Next to ride, ${clip.entry.rider} on ${clip.entry.horse}`; }
      panel.classList.remove("is-fault");
      drawMap(clip);
      const tick = jumping ? clockPanel(clip) : marksPanel(clip);
      await playClip(clip, tick, () => stop || jumpTo || closed);
      if (closed) return;
      if (jumpTo) { jumpTo = null; while (!clips[i].final) i += 1; }
      if (clips[i].final) {
        settle(clips[i]);
        sfx("register");
        if (!stop) await wait(pace(1300) / rate);
      }
    }
    if (closed) return;
    for (const clip of clips.filter((c) => c.final && !(c.round === 2 ? goneAgain : gone).has(c.entry.number))) settle(clip);
    controls.hidden = true;
    rider.replaceChildren();
    panel.replaceChildren();
    root.showResult(card);
    const best = card.entries[winner];
    call.textContent = `${best.rider} and ${best.horse} win`;
    if (!reducedMotion()) await wait(pace(900));
  };

  function playClip(clip, tick, cut) {
    return new Promise((resolve) => {
      const quick = 1000 / Math.max(1, pace(1000));
      let u = 0;
      let last = performance.now();
      let hoof = 0;
      stage.play(clip, 0);
      const step = (now) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        u += (dt * rate * quick) / clip.seconds;
        stage.play(clip, Math.min(1, u));
        tick(Math.min(1, u));
        if (now > hoof && !["piaffe", "pirouette"].includes(clip.gait)) { hoof = now + 620 / Math.min(2, rate); sfx("gallop"); }
        if (u >= 1 || cut()) { resolve(); return; }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
  }

  root.close = () => {
    closed = true;
    cancelAnimationFrame(raf);
    stage?.dispose();
    stage = null;
  };
  return root;
}
