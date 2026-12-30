/** What you look at while an event plays: a pitch, a leaderboard, a bracket or a fight. */
import { fightSetup } from "../fight-night.js";
import { webglAvailable } from "../gfx/webgl.js";
import { reducedMotion } from "../settings.js";
import { shortName } from "../sportSimulator.js";
import { el } from "./shell.js";
import { badgeSvg, surfaceSvg, teamColors } from "./sports-art.js";
import { art, percent } from "./sports-parts.js";
import { createPlays } from "./sports-plays.js";
import { PitchStage } from "./sports-stage.js";

const onPar = (n) => (n === 0 ? "E" : n > 0 ? `+${n}` : String(n));

/** The game itself, acted out from the broadcast camera, and a banner for the big moments. */
function pitchScene(event, live) {
  const banner = el("p", { className: "pitch__banner", hidden: true });
  const node = el("div", { className: "pitch pitch--live" }, [banner]);
  let stage = null;
  let plays = null;
  let closed = false;
  let latest = null;

  function act() {
    if (!stage || !latest) return;
    const { frame, speed, seconds, hold } = latest;
    stage.brisk = speed;
    stage.hold?.(hold);
    stage.report?.(frame);
    plays.show(live.frames.indexOf(frame), seconds * speed, hold * speed);
  }
  function start(made) {
    if (closed) { made.dispose(); return; }
    stage = made;
    drawing?.remove();
    plays = createPlays(stage, event, live.frames);
    act();
  }
  const flat = () => start(new PitchStage(node, event));
  let drawing = null;
  if (webglAvailable()) {
    // The drawn field holds the place while the stadium is built.
    drawing = art("pitch__ground", surfaceSvg(event));
    node.prepend(drawing);
    import("./sports-stadium.js").then(({ StadiumStage }) => StadiumStage.create(node, event, live.names)).then(start)
      .catch((error) => { console.warn("The stadium could not be drawn in 3D.", error); if (!closed && !stage) flat(); });
  } else flat();

  return {
    node,
    show(frame, view, speed, seconds, hold) {
      latest = { frame, speed, seconds, hold };
      act();
      banner.hidden = !frame.big || frame.side == null;
      if (banner.hidden) return;
      const name = frame.side === 0 ? event.home : event.away;
      banner.style.setProperty("--team", teamColors(name)[0]);
      banner.replaceChildren(art("crest", badgeSvg(event.sport, name)), el("span", { textContent: frame.text }));
      if (!reducedMotion()) banner.animate([{ transform: "translateY(-12px) scale(.92)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,1.4,.4,1)" });
    },
    dispose() { closed = true; stage?.dispose(); },
  };
}

/** The leaderboard, under the golfer being followed or over a drawing of the green. */
function golfScene(event, live, catalog) {
  const board = el("ol", { className: "leaders" });
  const drawn = () => art("pitch__ground", surfaceSvg(event));
  const { frames, focus } = live;
  let green = null;
  let closed = false;
  let latest = null;

  function act() {
    if (!green || !latest) return;
    const i = frames.indexOf(latest.frame);
    if (latest.frame.done) { green.finish(focus === event.winner); return; }
    // Without motion the picture is of the hole just played; with it, the next one is played now.
    const [from, to] = reducedMotion() ? [frames[i - 1] ?? latest.frame, latest.frame] : [latest.frame, frames[i + 1]];
    if (!to.done) green.play(i, to.totals[focus] - from.totals[focus], latest.seconds);
  }
  const view3d = webglAvailable() ? el("div", { className: "pitch pitch--live" }) : null;
  if (view3d) {
    import("./sports-green.js").then(({ createGreen }) => { if (!closed) { green = createGreen(view3d, focus); act(); } })
      .catch((error) => { console.warn("The green could not be drawn in 3D.", error); if (!closed) view3d.replaceChildren(drawn()); });
  }
  const node = view3d ? el("div", { className: "golf", style: `--rows:${Math.ceil(event.field.length / 2)}` }, [view3d, board]) : el("div", { className: "pitch pitch--listed" }, [drawn(), board]);
  return {
    node,
    show(frame, view, speed, seconds) {
      latest = { frame, seconds };
      act();
      const order = [...event.field].sort((a, b) => (frame.done ? Number(b === event.winner) - Number(a === event.winner) : 0) || frame.totals[a] - frame.totals[b]);
      board.replaceChildren(...order.map((name) => el("li", { className: name === focus ? "is-followed" : "" }, [
        el("span", { className: "leaders__place", textContent: String(1 + order.filter((other) => frame.totals[other] < frame.totals[name]).length) }),
        art("crest", badgeSvg("Golf", name)), el("strong", { textContent: shortName(catalog, "Golf", name) }),
        el("span", { className: "leaders__chance", textContent: percent(view.chances[name] ?? 0) }),
        el("span", { className: "leaders__score", textContent: onPar(frame.totals[name]) }),
      ])));
    },
    dispose() { closed = true; green?.dispose(); },
  };
}

function bracketScene(event, live, catalog) {
  const node = el("div", { className: "bracket" });
  const short = (name) => (name ? shortName(catalog, event.sport, name) : "To come");
  return {
    node,
    show(frame) {
      let index = 0;
      let slots = event.seeds;
      node.replaceChildren(...event.rounds.map((round, r) => {
        const next = [];
        const ties = round.map((tie, i) => {
          const played = index < frame.played;
          const latest = index === frame.played - 1;
          index += 1;
          const teams = [slots[i * 2], slots[i * 2 + 1]];
          next.push(played ? tie.winner : null);
          return el("div", { className: `tie${latest ? " is-latest" : ""}` }, teams.map((name) => el("span", {
            className: `tie__side${played && name === tie.winner ? " is-through" : ""}${played && name !== tie.winner ? " is-out" : ""}${name === live.focus ? " is-followed" : ""}`,
          }, [name ? art("crest", badgeSvg(event.sport, name)) : null, el("span", { textContent: short(name) }),
            played ? el("strong", { textContent: String(name === tie.home ? tie.homeScore : tie.awayScore) }) : null])));
        });
        slots = next;
        return el("div", { className: "bracket__round" }, [el("h4", { textContent: ["Quarterfinals", "Semifinals", "Final"][r] }), ...ties]);
      }));
    },
    dispose() {},
  };
}

/** Two faces on a drawn canvas, for browsers that cannot do 3D. */
function flatRing(host, { home, away }) {
  const faces = [home, away].map((person, i) => art(`flat-ring__face flat-ring__face--${i ? "right" : "left"}`, badgeSvg("Boxing", person)));
  host.append(art("pitch__ground", surfaceSvg({ sport: "Boxing", home: "", away: "" })), ...faces);
  const move = (face, x, turn = 0) => {
    if (!reducedMotion()) face.animate([{ transform: "none" }, { transform: `translateX(${x}px) rotate(${turn}deg)` }, { transform: "none" }], { duration: 240 });
  };
  return {
    play(frame) {
      if (frame.side == null) return;
      const way = frame.side === 0 ? 1 : -1;
      move(faces[frame.side], way * 26);
      move(faces[1 - frame.side], way * 10, way * 12);
      faces[1 - frame.side].classList.toggle("is-down", ["drop", "sub"].includes(frame.what));
      faces[frame.side].classList.remove("is-down");
    },
    dispose() {},
  };
}

function fightScene(event, live, catalog) {
  const host = el("div", { className: "ring" });
  const { home, away } = fightSetup(catalog, event);
  const bout = { home, away, cage: event.sport === "UFC" };
  const banner = el("p", { className: "pitch__banner", hidden: true });
  const node = el("div", { className: "pitch pitch--ring" }, [host, banner]);
  let ring = null;
  let closed = false;
  if (webglAvailable()) {
    import("./sports-ring.js")
      .then(({ createRing }) => { if (!closed) ring = createRing(host, bout); })
      .catch(() => { if (!closed) ring = flatRing(host, bout); });
  } else ring = flatRing(host, bout);
  return {
    node,
    show(frame, view, speed) {
      const winner = frame.done && event.winner ? Number(event.winner === event.away) : null;
      ring?.play({ ...frame, winner, stopped: winner != null && !event.stats.distance }, speed);
      banner.hidden = !frame.big;
      if (frame.big) banner.textContent = frame.text;
    },
    dispose() { closed = true; ring?.dispose(); },
  };
}

const SCENES = { golf: golfScene, bracket: bracketScene, fight: fightScene, game: pitchScene };

/** @returns {{ node: HTMLElement, show: (frame: object, view: object, speed: number, seconds: number, hold: number) => void, dispose: () => void }} */
export const sceneFor = (event, live, catalog) => SCENES[live.kind](event, live, catalog);
