/** The odds room: what each game costs, a bankroll simulator, and your own results against the maths. */
import { ACTIVITIES, fmtChips } from "../core.js";
import { track } from "../achievements.js";
import { ODDS_MODULES, edgeText, oddsSampler } from "../odds/index.js";
import { luckFor, simulateNights } from "../odds/bankroll.js";
import { openOddsCard } from "./odds-card.js";

const SVG = "http://www.w3.org/2000/svg";
const PAD = { left: 56, right: 12, top: 14, bottom: 34 };

const gameName = (id) => ACTIVITIES[id]?.name ?? id;
const signed = (n) => `${n < 0 ? "-" : "+"}${fmtChips(Math.abs(Math.round(n)))}`;
const percent = (p) => (p > 0 && p < 0.01 ? "under 1%" : `${Math.round(p * 100)}%`);

function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

/** A round axis step that gives about four gridlines. */
function niceStep(span) {
  const raw = span / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw);
}

/** The fan of simulated nights, with a readout that follows the pointer or the arrow keys. */
function fanChart(el, result, bankroll) {
  const { steps, bands } = result;
  const narrow = window.matchMedia("(max-width: 620px)").matches;
  const [W, H] = narrow ? [360, 260] : [1080, 340];
  const rounds = steps.at(-1);
  const top = Math.max(bankroll * 1.2, ...bands.map((b) => b.p90)) * 1.05;
  const x = (r) => PAD.left + (r / rounds) * (W - PAD.left - PAD.right);
  const y = (v) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);
  const line = (key) => bands.map((b, i) => `${x(steps[i]).toFixed(1)},${y(b[key]).toFixed(1)}`);
  const band = (hi, lo, cls) => svg("polygon", { points: [...line(hi), ...line(lo).reverse()].join(" "), class: cls });
  const step = niceStep(top);
  const grid = [];
  for (let v = 0; v <= top; v += step) {
    const label = svg("text", { x: PAD.left - 10, y: y(v) + 4, "text-anchor": "end" });
    label.textContent = fmtChips(v);
    grid.push(svg("line", { x1: PAD.left, x2: W - PAD.right, y1: y(v), y2: y(v), class: "fan__grid" }), label);
  }
  const foot = (narrow ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((f) => {
    const label = svg("text", { x: x(rounds * f), y: H - 10, "text-anchor": f === 0 ? "start" : f === 1 ? "end" : "middle" });
    label.textContent = f === 0 ? "Start" : `${Math.round(rounds * f).toLocaleString("en-US")} bets`;
    return label;
  });
  const hair = svg("line", { y1: PAD.top, y2: H - PAD.bottom, class: "fan__hair" });
  const dot = svg("circle", { r: 5, class: "fan__dot" });
  const picture = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "fan__svg", role: "img", "aria-label": "Chips held over the night in simulated play: the middle night, the middle half and the middle eighty percent." }, [
    ...grid, ...foot,
    svg("line", { x1: PAD.left, x2: W - PAD.right, y1: y(bankroll), y2: y(bankroll), class: "fan__start" }),
    band("p90", "p10", "fan__outer"), band("p75", "p25", "fan__inner"),
    svg("polyline", { points: line("p50").join(" "), class: "fan__median" }), hair, dot,
  ]);
  const readout = el("p", { className: "fan__readout", role: "status" });
  let index = bands.length - 1;
  const show = (i) => {
    index = Math.max(0, Math.min(bands.length - 1, i));
    const b = bands[index];
    hair.setAttribute("x1", x(steps[index]));
    hair.setAttribute("x2", x(steps[index]));
    dot.setAttribute("cx", x(steps[index]));
    dot.setAttribute("cy", y(b.p50));
    readout.replaceChildren(
      `After ${steps[index].toLocaleString("en-US")} bets: `, el("strong", { textContent: fmtChips(Math.round(b.p50)) }),
      ` on a middling night. Eight nights in ten fall between ${fmtChips(Math.round(b.p10))} and ${fmtChips(Math.round(b.p90))}.`,
    );
  };
  const chart = el("div", {
    className: "fan", tabIndex: 0, role: "group", "aria-label": "Simulated nights. Left and right arrows move along the night.",
    onpointermove: (e) => {
      const box = picture.getBoundingClientRect();
      const r = (((e.clientX - box.left) / box.width) * W - PAD.left) / (W - PAD.left - PAD.right);
      show(Math.round(r * (bands.length - 1)));
    },
    onkeydown: (e) => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!move) return;
      e.preventDefault();
      e.stopPropagation();
      show(index + move * 3);
    },
  }, [picture]);
  show(index);
  const key = (cls, text) => el("span", {}, [el("i", { className: cls }), text]);
  return el("div", {}, [
    el("div", { className: "fan__legend" }, [key("is-median", "Middle night"), key("is-inner", "Middle half of nights"), key("is-outer", "Eight nights in ten"), key("is-start", "What you came with")]),
    chart, readout,
  ]);
}

/** @param {object} ctx shared renderer context */
export function buildOddsRenderers(ctx) {
  const { el, banner, goBack } = ctx;
  // Kept between renders so stepping away and back does not lose the set-up.
  const setup = { game: "blackjack", bankroll: 500, bet: 10, rounds: 400, seed: 1 };

  function edgeList(games) {
    const worst = Math.max(...games.map((g) => g.edge));
    return el("ul", { className: "edge-list" }, games.map((g) => el("li", {}, [
      el("button", { type: "button", className: "edge-row", "aria-label": `${gameName(g.id)}, house edge ${edgeText(g.edge)}. Show every bet.`, onclick: () => openOddsCard(g.id) }, [
        el("span", { className: "edge-row__name" }, [gameName(g.id), el("small", { textContent: g.bet })]),
        el("span", { className: "edge-row__track" }, [el("i", { style: `width:${g.edge > 0 ? Math.max(0.6, (g.edge / worst) * 100) : 0}%` })]),
        el("span", { className: "edge-row__value", textContent: edgeText(g.edge) }),
      ]),
    ])));
  }

  function simulator(games) {
    const out = el("div", { className: "sim__out" });
    const run = () => {
      const game = games.find((g) => g.id === setup.game) ?? games[0];
      const bet = Math.min(setup.bet, setup.bankroll);
      const result = simulateNights(game, { ...setup, bet });
      const fact = (value, label) => el("div", { className: "stat-row" }, [el("strong", { textContent: value }), el("span", { textContent: label })]);
      const quarters = [0.25, 0.5, 0.75, 1].map((f) => Math.round(f * (result.steps.length - 1)));
      out.replaceChildren(
        el("div", { className: "sim__facts" }, [
          fact(percent(result.ahead), "of nights end ahead"),
          fact(percent(result.broke), "of nights go broke"),
          fact(signed(result.average - setup.bankroll), "average result"),
        ]),
        fanChart(el, result, setup.bankroll),
        el("details", { className: "sim__table" }, [
          el("summary", { textContent: "Show the numbers" }),
          el("div", { className: "ledger-table-wrap" }, [el("table", { className: "ledger-table" }, [
            el("thead", {}, [el("tr", {}, ["Bets played", "Bad night (1 in 10)", "Middle night", "Good night (1 in 10)"].map((h) => el("th", { scope: "col", textContent: h })))]),
            el("tbody", {}, quarters.map((i) => el("tr", {}, [
              el("th", { scope: "row", textContent: result.steps[i].toLocaleString("en-US") }),
              ...["p10", "p50", "p90"].map((k) => el("td", { textContent: fmtChips(Math.round(result.bands[i][k])) })),
            ]))),
          ])]),
        ]),
        el("p", { className: "dim", textContent: `${result.nights} simulated nights of ${game.bet.toLowerCase()}, drawn from the same odds as the game itself. A night stops when the chips left no longer cover the bet.` }),
      );
      track("simulate", { game: game.id });
    };
    const pick = (label, key, options) => el("label", { className: "sim__field" }, [label, el("select", {
      onchange: (e) => { setup[key] = key === "game" ? e.target.value : Number(e.target.value); run(); },
    }, options.map(([value, text]) => el("option", { value: String(value), textContent: text, selected: String(value) === String(setup[key]) })))]);
    run();
    return el("div", {}, [
      el("div", { className: "sim__controls" }, [
        pick("Game", "game", games.map((g) => [g.id, gameName(g.id)])),
        pick("Chips you bring", "bankroll", [200, 500, 1000, 5000].map((n) => [n, fmtChips(n)])),
        pick("Each bet", "bet", [5, 10, 25, 50, 100].map((n) => [n, fmtChips(n)])),
        pick("Bets in the night", "rounds", [100, 400, 1000, 2000].map((n) => [n, n.toLocaleString("en-US")])),
        el("button", { type: "button", className: "btn", textContent: "Play new nights", onclick: () => { setup.seed += 1; run(); } }),
      ]),
      out,
    ]);
  }

  function ownResults(games) {
    const rows = games
      .map((g) => ({ ...g, own: luckFor(ctx.session.wallet.transactions, g.id, g) }))
      .filter((g) => g.own);
    if (!rows.length) return el("p", { textContent: "Play a few bets and come back. This shows how lucky you have been." });
    const verdict = (z) => (Math.abs(z) < 1 ? "About as expected" : `${Math.abs(z) < 2 ? "" : "Very "}${z > 0 ? "lucky" : "unlucky"}`.replace(/^./, (c) => c.toUpperCase()));
    return el("div", { className: "ledger-table-wrap" }, [el("table", { className: "ledger-table luck-table" }, [
      el("thead", {}, [el("tr", {}, ["Game", "Bet in total", "Odds say", "You got", "Luck"].map((h) => el("th", { scope: "col", textContent: h })))]),
      el("tbody", {}, rows.map(({ id, own }) => el("tr", {}, [
        el("th", { scope: "row", textContent: gameName(id) }),
        el("td", { textContent: fmtChips(own.wagered) }),
        el("td", { textContent: signed(own.expected) }),
        el("td", { className: own.net >= 0 ? "is-win" : "is-loss", textContent: signed(own.net) }),
        el("td", {}, [
          el("span", { className: "luck", "aria-hidden": "true" }, [el("i", { style: `left:${50 + (Math.max(-3, Math.min(3, own.luck)) / 3) * 50}%` })]),
          el("span", { textContent: verdict(own.luck) }),
        ]),
      ]))),
    ])]);
  }

  function renderOddsRoom() {
    const body = el("div", {}, [el("p", { className: "dim", role: "status", textContent: "Working out the odds" })]);
    Promise.all(Object.keys(ODDS_MODULES).map((id) => oddsSampler(id).then((s) => ({ id, ...s })))).then((all) => {
      const games = all.sort((a, b) => a.edge - b.edge);
      body.replaceChildren(
        el("section", { className: "panel" }, [
          el("h2", { textContent: "What each game costs" }),
          el("p", { textContent: "The house edge is the share of every bet the casino keeps in the long run. Shorter is better for you. Pick a game to see all of its bets." }),
          edgeList(games),
        ]),
        el("section", { className: "panel" }, [
          el("h2", { textContent: "How a night could go" }),
          el("p", { textContent: "Choose a game and a budget, and play the same night hundreds of times over." }),
          simulator(games),
        ]),
        el("section", { className: "panel" }, [
          el("h2", { textContent: "Your luck so far" }),
          ownResults(games),
          el("p", { className: "dim", textContent: "Counts your most recent bets, measured against the plainest bet in each game. The band marks where about two in three players land." }),
        ]),
      );
    }).catch((err) => {
      console.error(err);
      body.replaceChildren(el("p", { className: "error", role: "alert", textContent: "The odds could not be loaded. Go back and try again." }));
    });
    return el("div", { className: "odds-room" }, [
      banner("Odds room"),
      body,
      el("div", { className: "menu-list" }, [el("button", { type: "button", className: "menu-btn back", innerHTML: '<span class="num">0</span> Back', onclick: () => goBack() })]),
    ]);
  }

  return { "odds-room": renderOddsRoom };
}
