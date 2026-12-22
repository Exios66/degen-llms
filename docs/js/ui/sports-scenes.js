/** What you look at while an event plays: a pitch, a leaderboard, a bracket or a fight. */
import { fightSetup } from "../fight-night.js";
import { seeded } from "../gfx/hash.js";
import { webglAvailable } from "../gfx/webgl.js";
import { reducedMotion } from "../settings.js";
import { shortName } from "../sportSimulator.js";
import { el } from "./shell.js";
import { badgeSvg, surfaceSvg, teamColors } from "./sports-art.js";
import { art, percent } from "./sports-parts.js";

const onPar = (n) => (n === 0 ? "E" : n > 0 ? `+${n}` : String(n));

/** How many of each side show on the surface, and how far they spread around the ball. */
const SQUADS = { NFL: [8, 17], NCAAF: [8, 17], NBA: [5, 30], NCAAB: [5, 30], NHL: [5, 34], Soccer: [8, 40], Tennis: [1, 0], MLB: [9, 0] };
/** Where the fielding side stands, from the catcher out. */
const FIELDERS = [[50, 95], [50, 57], [64, 52], [57, 38], [43, 38], [36, 52], [28, 24], [50, 14], [72, 24]];

/** The surface from above with both sides and the ball on it, and a banner for the big moments. */
function pitchScene(event) {
  const ball = el("i", { className: `ball ball--${event.sport.toLowerCase()}` });
  const banner = el("p", { className: "pitch__banner", hidden: true });
  const rng = seeded(event.label.length * 977);
  const [size, spread] = SQUADS[event.sport] ?? [0, 0];
  const squads = [event.home, event.away].map((name, side) => {
    const [main, second] = side ? ["#f6f1e6", teamColors(name)[0]] : teamColors(name);
    return Array.from({ length: size }, () => el("i", { className: "player", style: `--kit:${main};--trim:${second}` }));
  });
  const node = el("div", { className: "pitch" }, [art("pitch__ground", surfaceSvg(event)), ...squads.flat(), ball, banner]);
  const put = (dot, x, y) => { dot.style.left = `${Math.min(97, Math.max(3, x))}%`; dot.style.top = `${Math.min(94, Math.max(6, y))}%`; };

  /** Home keeps to the right of the ball and away to the left, each a line deep in front of the next. */
  function line(x, y) {
    squads.forEach((squad, side) => squad.forEach((dot, i) => {
      if (event.sport === "Tennis") { put(dot, side ? 9 : 91, y + (rng() - 0.5) * 34); return; }
      const deep = 3 + ((i % 3) / 2) * spread + rng() * 5;
      put(dot, x + (side ? -deep : deep), y + ((i + 0.5) / squad.length - 0.5) * 78 + (rng() - 0.5) * 12);
    }));
  }

  /** In baseball one side is in the field and the other sends a batter up. */
  function field(batting) {
    squads[1 - batting].forEach((dot, i) => { dot.hidden = false; put(dot, ...FIELDERS[i]); });
    squads[batting].forEach((dot, i) => { dot.hidden = i > 0; put(dot, 46.5, 84); });
  }

  const place = (x, y) => {
    put(ball, x, y);
    if (event.sport !== "MLB") line(x, y);
  };
  place(50, 50);
  if (event.sport === "MLB") field(1);
  return {
    node,
    show(frame) {
      const scored = frame.side !== null;
      if (event.sport === "MLB" && frame.used && !frame.done) field(frame.used[1] > frame.used[0] ? 1 : 0);
      // Each side scores in the other's end.
      const ends = event.sport === "MLB" ? [50 + (rng() - 0.5) * 60, 12 + rng() * 14] : [frame.side === 0 ? 6 : 94, 50 + (rng() - 0.5) * 12];
      if (frame.done || !frame.used && !scored) place(50, 50);
      else if (scored) place(...ends);
      else place(24 + rng() * 52, 22 + rng() * 56);
      banner.hidden = !frame.big;
      if (!frame.big) return;
      const name = frame.side === 0 ? event.home : event.away;
      banner.style.setProperty("--team", teamColors(name)[0]);
      banner.replaceChildren(art("crest", badgeSvg(event.sport, name)), el("span", { textContent: frame.text }));
      if (!reducedMotion()) banner.animate([{ transform: "translateY(12px) scale(.92)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,1.4,.4,1)" });
    },
    dispose() {},
  };
}

function golfScene(event, live, catalog) {
  const board = el("ol", { className: "leaders" });
  const node = el("div", { className: "pitch pitch--listed" }, [art("pitch__ground", surfaceSvg(event)), board]);
  return {
    node,
    show(frame, view) {
      const order = [...event.field].sort((a, b) => (frame.done ? Number(b === event.winner) - Number(a === event.winner) : 0) || frame.totals[a] - frame.totals[b]);
      board.replaceChildren(...order.map((name) => el("li", { className: name === live.focus ? "is-followed" : "" }, [
        el("span", { className: "leaders__place", textContent: String(1 + order.filter((other) => frame.totals[other] < frame.totals[name]).length) }),
        art("crest", badgeSvg("Golf", name)), el("strong", { textContent: shortName(catalog, "Golf", name) }),
        el("span", { className: "leaders__chance", textContent: percent(view.chances[name] ?? 0) }),
        el("span", { className: "leaders__score", textContent: onPar(frame.totals[name]) }),
      ])));
    },
    dispose() {},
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
      ring?.play({ ...frame, winner }, speed);
      banner.hidden = !frame.big;
      if (frame.big) banner.textContent = frame.text;
    },
    dispose() { closed = true; ring?.dispose(); },
  };
}

const SCENES = { golf: golfScene, bracket: bracketScene, fight: fightScene, game: pitchScene };

/** @returns {{ node: HTMLElement, show: (frame: object, view: object, speed: number) => void, dispose: () => void }} */
export const sceneFor = (event, live, catalog) => SCENES[live.kind](event, live, catalog);
