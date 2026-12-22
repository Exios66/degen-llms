/**
 * The race as you watch it: the picture (3D, or a flat canvas without WebGL) with
 * the running order, the race call and the clock laid over it.
 */
import { webglAvailable } from "./gfx/webgl.js";
import { getJockeySilks } from "./horse-sprites.js";
import { buildRacePlan, marginText, RACE_LENGTH, STRETCH_AT, TRACK, trackPoint } from "./race-plan.js";
import { trackOdds } from "./racing-tote.js";
import { pace, reducedMotion } from "./settings.js";
import { sfx } from "./sound.js";
import { el } from "./ui/shell.js";

/** A numbered saddlecloth. */
export function saddlecloth(number, attrs = {}) {
  const silks = getJockeySilks(number);
  return el("span", { className: "saddlecloth", style: `--cloth:${silks.cloth};--ink:${silks.ink}`, textContent: String(number), ...attrs });
}

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function createRaceView() {
  const picture = el("div", { className: "race-view__picture" });
  const order = el("ol", { className: "race-order", "aria-label": "Running order" });
  const call = el("p", { className: "race-call", role: "status", "aria-live": "polite" });
  const togo = el("span", { className: "race-togo" });
  const map = el("div", { className: "race-map", "aria-hidden": "true" });
  const photo = el("figure", { className: "race-photo", hidden: "" });
  const speed = el("button", { type: "button", className: "btn btn--quiet race-speed" });
  const skip = el("button", { type: "button", className: "btn btn--quiet race-skip" }, ["Skip ahead"]);
  const controls = el("div", { className: "race-controls", hidden: "" }, [speed, skip]);
  const loading = el("p", { className: "race-view__loading", textContent: "Saddling up" });
  const root = el("div", { className: "race-view", "data-state": "parade" }, [picture, loading, order, map, togo, call, controls, photo]);

  let stage = null;
  let closed = false;
  let card = null;
  let winPrice = null;
  let winner = null;
  let raf = 0;
  let rate = 1;
  const setRate = (value) => { rate = value; speed.textContent = `${value}× speed`; speed.setAttribute("aria-label", `Playing at ${value} times speed. Change speed`); };
  setRate(1);
  speed.onclick = () => setRate(rate === 1 ? 2 : rate === 2 ? 4 : 1);

  const ready = (async () => {
    if (webglAvailable()) {
      try {
        const { createRaceStage } = await import("./gfx/horse-race-scene.js");
        if (closed) return;
        stage = await createRaceStage(picture);
      } catch (error) {
        console.warn("Race drawn flat:", error.message);
        picture.replaceChildren();
      }
    }
    if (!stage && !closed) {
      const { RaceCanvas } = await import("./gfx/horse-race-2d.js");
      stage = new RaceCanvas(picture);
    }
    if (closed) { stage?.dispose(); return; }
    loading.remove();
    if (card) show();
  })();

  function show() {
    stage.setField(card.entries);
    stage.setBoard(boardPrices);
    if (winner != null) stage.showWinner(winner);
  }

  function boardPrices(g, w, h, { display, ui }) {
    g.fillStyle = "#ffd98a"; g.font = `44px ${display}`; g.fillText(card.track, 36, 62);
    g.fillStyle = "#bcaebb"; g.font = `600 26px ${ui}`; g.textAlign = "right"; g.fillText("Win odds", w - 36, 58); g.textAlign = "left";
    card.entries.forEach((horse, i) => {
      const x = 36 + (i % 2) * 490; const y = 122 + Math.floor(i / 2) * 60;
      cloth(g, horse.number, x, y - 32, 42, ui);
      g.fillStyle = "#fff4e0"; g.font = `600 32px ${ui}`; g.fillText(horse.name.slice(0, 18), x + 58, y);
      g.fillStyle = "#ffd98a"; g.textAlign = "right"; g.fillText(trackOdds(winPrice(horse.number)), x + 452, y); g.textAlign = "left";
    });
  }

  function boardOrder(numbers, title) {
    return (g, w, h, { display, ui }) => {
      g.fillStyle = "#ffd98a"; g.font = `52px ${display}`; g.fillText(title, 36, 76);
      numbers.slice(0, 4).forEach((n, i) => {
        const x = 40 + i * 240;
        cloth(g, n, x + 46, 118, 116, ui);
        g.fillStyle = "#bcaebb"; g.font = `600 30px ${ui}`; g.textAlign = "center"; g.fillText(["1st", "2nd", "3rd", "4th"][i], x + 104, 282); g.textAlign = "left";
      });
    };
  }

  function cloth(g, number, x, y, size, ui) {
    const silks = getJockeySilks(number);
    g.fillStyle = silks.cloth; g.beginPath(); g.roundRect(x, y, size, size, size * 0.18); g.fill();
    g.fillStyle = silks.ink; g.font = `800 ${size * 0.62}px ${ui}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(number), x + size / 2, y + size / 2 + size * 0.04);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
  }

  /** A little oval with a dot for each horse. */
  const SVG = "http://www.w3.org/2000/svg";
  let dots = [];
  function drawMap(backed) {
    const half = TRACK.half; const r = TRACK.radius + 8;
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", `${-half - r - 8} ${-r - 8} ${(half + r + 8) * 2} ${(r + 8) * 2}`);
    svg.innerHTML = `<rect class="race-map__track" x="${-half - r}" y="${-r}" width="${(half + r) * 2}" height="${r * 2}" rx="${r}"/><path class="race-map__line" d="M${TRACK.finishX} ${r - 13}v26"/>`;
    dots = card.entries.map((horse) => {
      const dot = document.createElementNS(SVG, "circle");
      dot.setAttribute("r", backed.has(horse.number) ? "11" : "8");
      dot.setAttribute("style", `fill:${getJockeySilks(horse.number).cloth}`);
      if (backed.has(horse.number)) dot.setAttribute("class", "is-backed");
      svg.append(dot);
      return dot;
    });
    map.replaceChildren(svg);
  }

  function setOrder(numbers, backed) {
    const key = numbers.join();
    if (order.dataset.key === key) return;
    order.dataset.key = key;
    const before = new Map([...order.children].map((li) => [li.dataset.number, li.offsetTop]));
    const rows = numbers.map((n) => order.querySelector(`[data-number="${n}"]`) ?? el("li", { "data-number": String(n), className: backed.has(n) ? "is-backed" : "" }, [saddlecloth(n), el("span", { textContent: card.entries.find((h) => h.number === n).name })]));
    order.replaceChildren(...rows);
    if (reducedMotion()) return;
    for (const li of rows) {
      const from = before.get(li.dataset.number);
      if (from != null && from !== li.offsetTop) li.animate([{ transform: `translateY(${from - li.offsetTop}px)` }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    }
  }

  root.replay = true;
  root.setCard = (next, price) => {
    card = next;
    winPrice = price;
    winner = null;
    root.dataset.state = "parade";
    call.textContent = "";
    if (stage) show();
  };
  root.look = (number) => { if (root.dataset.state === "parade") stage?.focus(card.entries.findIndex((h) => h.number === number)); };
  root.showResult = (done) => {
    winner = done.entries.findIndex((h) => h.number === done.results[0]);
    root.dataset.state = "result";
    setOrder(done.results, new Set());
    if (stage) stage.showWinner(winner);
  };

  /** Run the race already drawn in `card.results`. Resolves when the result is official. */
  root.run = async (race, backed, follow) => {
    await ready;
    if (closed) return;
    const finish = race.results;
    const plan = buildRacePlan({ horses: card.entries, order: finish, seed: card.label });
    winner = null;
    order.dataset.key = "";
    order.replaceChildren();
    drawMap(backed);
    root.dataset.state = "race";
    controls.hidden = false;
    stage.loadGate(plan);
    await new Promise((resolve) => {
      const quick = 1000 / Math.max(1, pace(1000));
      let clock = -2.2;
      let last = performance.now();
      let calls = 0;
      let hoof = 0;
      let boardKey = "";
      const step = (now) => {
        if (closed) { resolve(); return; }
        raf = requestAnimationFrame(step);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        const nearWire = clock > plan.winTime - 0.25 && clock < plan.winTime + 0.45;
        const before = clock;
        clock += dt * (nearWire ? 0.35 : rate * quick);
        if (before < 0 && clock >= 0) sfx("gate");
        stage.setClock(clock);
        while (calls < plan.calls.length && plan.calls[calls].t <= clock) { call.textContent = plan.calls[calls].text; calls += 1; }
        const running = plan.standings(Math.max(0.6, clock));
        if (clock > 0.6) { setOrder(running, backed); follow(running); }
        const key = running.slice(0, 4).join();
        if (key !== boardKey && clock > 0.6) { boardKey = key; stage.setBoard(boardOrder(running, clock < plan.winTime ? "Running order" : "Under the wire")); }
        const state = plan.at(Math.max(0, clock));
        state.forEach((r, i) => { const p = trackPoint(r.s, 8); dots[i].setAttribute("cx", p.x.toFixed(1)); dots[i].setAttribute("cy", p.z.toFixed(1)); });
        const left = Math.max(0, RACE_LENGTH - Math.max(...state.map((r) => r.s)));
        togo.textContent = clock < 0 ? "At the gate" : left > 1 ? `${Math.ceil(left / 10) * 10} m to go` : "Finish";
        root.classList.toggle("is-stretch", state.some((r) => r.s > STRETCH_AT) && left > 0);
        if (clock > 0.3 && clock < plan.winTime + 1 && now > hoof) { hoof = now + 430 / Math.min(2, rate); sfx("gallop"); }
        if (clock > plan.winTime + 2.6) { cancelAnimationFrame(raf); resolve(); }
      };
      skip.onclick = () => { clock = clock < plan.winTime - 3 ? plan.winTime - 3 : plan.winTime + 2.7; };
      if (reducedMotion()) { clock = plan.winTime + 2.5; calls = plan.calls.length - 1; }
      raf = requestAnimationFrame(step);
    });
    if (closed) return;
    controls.hidden = true;
    setOrder(finish, backed);
    if (plan.photo) {
      const print = stage.photo(plan);
      photo.replaceChildren(print, el("figcaption", { textContent: `Photo finish: ${card.entries.find((h) => h.number === finish[0]).name} by ${marginText(plan.margin)}` }));
      photo.hidden = false;
      sfx("tick");
      await wait(Math.max(900, pace(2600)));
      photo.hidden = true;
      if (closed) return;
    }
    call.textContent = `${card.entries.find((h) => h.number === finish[0]).name} wins by ${marginText(plan.margin)}`;
    winner = card.entries.findIndex((h) => h.number === finish[0]);
    stage.setBoard(boardOrder(finish, "Official result"));
    stage.showWinner(winner);
    root.dataset.state = "result";
    root.classList.remove("is-stretch");
  };

  root.close = () => {
    closed = true;
    cancelAnimationFrame(raf);
    stage?.dispose();
    stage = null;
  };
  return root;
}
