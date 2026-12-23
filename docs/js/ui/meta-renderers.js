/** Player stats and the staff list, shared by the casino and the resort walk. */
import { ACTIVITIES, fmtChips, getCasinoTimeMs } from "../core.js";
import { oddsSampler } from "../odds/index.js";
import { nextTier, tierForWagered } from "../rewards.js";
import { clearStaffOverride, editableStaffEntries, setStaffOverrides, updateStaffOverride } from "../staff-manifest.js";
import { chipEntries, placeName } from "./cashier-renderers.js";
import { confirmDialog } from "./dialogs.js";
import { balanceChart, resultBars, signed } from "./money-charts.js";
import { choices, outcomeNote, paintCast } from "./resort-kit.js";

const GAMES = new Set(["blackjack", "holdem", "roulette", "craps", "slots", "lottery", "sportsbook", "trading_desk", "arcade", "horse_racing", "dressage", "jumper"]);
/** Bets here are between guests, or have no fixed price to compare with. */
const NO_HOUSE_EDGE = new Set(["holdem", "arcade"]);
/** With fewer bets than this a result says nothing about the odds. */
const ENOUGH_BETS = 20;
const GAME_KINDS = new Set(["wager", "win", "push", "refund"]);
const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

const hoursText = (ms) => {
  const minutes = Math.floor((ms || 0) / 60_000);
  return minutes < 60 ? plural(minutes, "minute") : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

/** What the ledger shows for each game: how much was bet, and what came of it. */
export function ledgerByGame(transactions) {
  const games = {};
  for (const tx of transactions) {
    if (!GAMES.has(tx.activity) || !GAME_KINDS.has(tx.kind)) continue;
    const game = (games[tx.activity] ??= { wagered: 0, net: 0, bets: 0 });
    game.net += tx.amount;
    if (tx.kind === "wager") {
      game.wagered -= tx.amount;
      game.bets += 1;
    }
  }
  return games;
}

/** Money that went on everything other than games, largest first: [[place, amount], ...]. */
export function resortSpending(transactions) {
  const spent = {};
  for (const tx of transactions) {
    if (GAMES.has(tx.activity) || tx.kind === "cash_out" || tx.kind === "buy_in" || tx.amount >= 0) continue;
    const place = placeName(tx.activity);
    spent[place] = (spent[place] ?? 0) - tx.amount;
  }
  return Object.entries(spent).sort((a, b) => b[1] - a[1]);
}

/** Expected result for each game's bets at its plainest bet. Games without figures are left out. */
export async function expectedResults(games) {
  const entries = await Promise.all(Object.entries(games).filter(([id, game]) => game.wagered > 0 && !NO_HOUSE_EDGE.has(id)).map(async ([id, game]) => {
    try {
      return [id, -game.wagered * (await oddsSampler(id)).edge];
    } catch {
      return null;
    }
  }));
  return Object.fromEntries(entries.filter((entry) => entry && Number.isFinite(entry[1])));
}

export function buildMetaRenderers(ctx) {
  const { el, banner, chipLine, statusBanner, showStatus, pushView, goBack, render, persist } = ctx;
  const BACK = { label: "Back", run: () => goBack() };
  const heading = (title, line) => el("header", { className: "place-head" }, [banner(title), line ? el("p", { textContent: line }) : null]);
  const gameName = (id) => ACTIVITIES[id]?.name?.replace("Mandalay Bay ", "").replace("Mandalay ", "") ?? placeName(id);

  /* ── Player stats ───────────────────────────────────────────────────── */

  function againstTheOdds() {
    const games = ledgerByGame(ctx.session.wallet.transactions);
    const ids = Object.keys(games).sort((a, b) => games[b].wagered - games[a].wagered);
    if (!ids.length) return null;
    const draw = (expected) => {
      const known = ids.filter((id) => expected[id] !== undefined);
      const luck = known.reduce((sum, id) => sum + games[id].net - expected[id], 0);
      const lost = known.reduce((sum, id) => sum - expected[id], 0);
      const bets = known.reduce((sum, id) => sum + games[id].bets, 0);
      const loss = lost < 1 ? "less than $1" : fmtChips(Math.round(lost));
      const entries = ctx.session.wallet.transactions.length;
      return [
        resultBars(ids.map((id) => ({
          name: gameName(id), note: `${plural(games[id].bets, "bet")}, ${fmtChips(games[id].wagered)} wagered`, net: games[id].net, expected: expected[id] ?? null,
        })), { title: "Against the odds" }),
        known.length ? el("p", { className: "results__verdict", textContent: bets < ENOUGH_BETS
          ? `Too early to tell. On average ${bets === 1 ? "that bet loses" : `those ${bets} bets lose`} ${loss}, and the rest is luck.`
          : `On average those bets lose ${loss}. You are ${fmtChips(Math.abs(Math.round(luck)))} ${luck >= 0 ? "better" : "worse"} off than that.` }) : null,
        el("p", { className: "dim", textContent: `${entries === 1 ? "Counts the one entry in your ledger so far." : `Counts the last ${entries.toLocaleString("en-US")} ledger entries.`} The prediction uses each game's plainest bet, so long shots and side bets would cost more. Hold'em is played against the other guests, so it has no house edge.` }),
      ];
    };
    const node = el("section", { className: "panel" }, draw({}));
    expectedResults(games).then((expected) => node.replaceChildren(...draw(expected).filter(Boolean)));
    return node;
  }

  function lifetimeTable() {
    const rows = Object.entries(ctx.session.activityStats).filter(([id, s]) => GAMES.has(id) && s.handsOrBets);
    if (!rows.length) return outcomeNote(null, "No games yet. The first one you sit down at starts the record.");
    rows.sort((a, b) => b[1].handsOrBets - a[1].handsOrBets);
    return el("section", { className: "panel" }, [
      el("h2", { textContent: "Every game so far" }),
      el("table", { className: "record" }, [
        el("thead", {}, [el("tr", {}, ["Game", "Visits", "Bets", "Result"].map((text) => el("th", { scope: "col", textContent: text })))]),
        el("tbody", {}, rows.map(([id, s]) => el("tr", {}, [
          el("th", { scope: "row", textContent: gameName(id) }), el("td", { textContent: s.visits.toLocaleString("en-US") }), el("td", { textContent: s.handsOrBets.toLocaleString("en-US") }),
          el("td", { className: s.netWinnings > 0 ? "is-in" : "", textContent: s.netWinnings === 0 ? "Even" : signed(s.netWinnings) }),
        ]))),
      ]),
    ]);
  }

  function renderStats() {
    const { session } = ctx;
    const { wallet, activityStats } = session;
    const all = Object.entries(activityStats).filter(([id]) => GAMES.has(id)).map(([, s]) => s);
    const net = all.reduce((sum, s) => sum + s.netWinnings, 0);
    const bets = all.reduce((sum, s) => sum + s.handsOrBets, 0);
    const wagered = session.rewards?.lifetimeWagered ?? wallet.totalWagered;
    const tier = tierForWagered(wagered);
    const next = nextTier(tier.id);
    const spending = resortSpending(wallet.transactions);
    const most = spending[0]?.[1] ?? 1;
    const tile = (label, value, note, tone = "") => el("div", { className: `tally ${tone}` }, [el("dt", { textContent: label }), el("dd", { textContent: value }), el("p", { textContent: note })]);
    return el("div", { className: "resort" }, [
      heading("Player stats", `${session.playerName}'s time at the resort, counted chip by chip.`), chipLine(),
      el("dl", { className: "tallies" }, [
        tile("Won or lost on games", net === 0 ? "Even" : signed(net), plural(bets, "bet"), net > 0 ? "is-up" : ""),
        tile("Wagered", fmtChips(wagered), next ? `${fmtChips(next.minWagered - wagered)} to ${next.label}` : "The top tier"),
        tile("Card", tier.label, "MGM Rewards tier"),
        tile("Time here", session.slotId == null ? "Guest visit" : hoursText(getCasinoTimeMs(session)), session.slotId == null ? "Nothing is being saved" : "With the doors open"),
      ]),
      el("section", { className: "panel" }, [balanceChart(chipEntries(session), { title: "Chips on you", now: wallet.balance, adds: "Every bet, win, drink and dinner adds a point." })]),
      againstTheOdds(),
      lifetimeTable(),
      spending.length ? el("section", { className: "panel" }, [
        el("h2", { textContent: "Spent around the resort" }),
        el("ul", { className: "spend" }, spending.slice(0, 8).map(([place, amount]) => el("li", {}, [
          el("span", { textContent: place }), el("i", { "aria-hidden": "true" }, [el("b", { style: `width:${(amount / most) * 100}%` })]), el("strong", { textContent: fmtChips(amount) }),
        ]))),
      ]) : null,
      choices([{ label: "Chip ledger", note: "Line by line", run: () => pushView("cashier-ledger") }], BACK),
    ]);
  }

  /* ── Staff ──────────────────────────────────────────────────────────── */

  const roleText = (entry) => (entry.category === "dealers" ? entry.games.map(gameName).join(", ") : placeName(entry.role));

  function portrait(entry, size) {
    const canvas = el("canvas", { width: String(size), height: String(size), "aria-hidden": "true" });
    paintCast(canvas, entry.category === "dealers" ? entry : entry.id, { frame: "face" });
    return canvas;
  }

  function renderStaffManifest() {
    const entries = editableStaffEntries(ctx.session);
    const card = (entry, i) => el("li", {}, [el("button", { type: "button", className: "menu-btn", onclick: () => pushView("staff-manifest-edit", { staffId: entry.id, category: entry.category }) }, [
      i < 9 ? el("span", { className: "num", textContent: `${i + 1}` }) : null, portrait(entry, 144),
      el("strong", { textContent: entry.name }), el("small", { textContent: roleText(entry) }), entry.customized ? el("em", { textContent: "Your version" }) : null,
    ])]);
    const changed = entries.some((entry) => entry.customized);
    return el("div", { className: "resort" }, [
      statusBanner(), heading("Staff", "Everyone on tonight. Rename them, rewrite them, and give them something to text you about."),
      el("ul", { className: "staff-grid menu-list staff-manifest-list" }, entries.map(card)),
      changed ? el("div", { className: "action-bar" }, [el("button", { type: "button", className: "btn", textContent: "Put everyone back", onclick: async () => {
        const yes = await confirmDialog({ title: "Put everyone back?", text: "Every name, story and text you wrote on this save goes back to how it was.", confirm: "Put them back", danger: true });
        if (!yes) return;
        setStaffOverrides(ctx.session, null);
        persist();
        showStatus("Everyone is back to their old selves.");
        render();
      } })]) : null,
      choices([], BACK),
    ]);
  }

  /** "Label :: Reply" lines to texts and back. */
  const textsToLines = (texts) => texts.map((t) => `${t.label} :: ${t.reply}`).join("\n");
  const linesToTexts = (lines) => lines.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [label, ...reply] = line.split("::");
    return { label: label.trim(), reply: reply.join("::").trim() || "…" };
  }).filter((t) => t.label);

  function renderStaffManifestEdit({ staffId, category }) {
    const entry = editableStaffEntries(ctx.session).find((e) => e.id === staffId && e.category === category);
    if (!entry) return el("div", { className: "resort" }, [heading("Staff"), outcomeNote({ ok: false, message: "They are not on the rota any more." }), choices([], BACK)]);
    const field = (id, label, help, control) => {
      control.id = `staff-${id}`;
      return el("div", { className: "form-row" }, [el("label", { for: control.id, textContent: label }), control, help ? el("p", { className: "dim", textContent: help }) : null]);
    };
    const area = (rows, value, placeholder = "") => el("textarea", { rows: String(rows), placeholder, textContent: value ?? "" });
    const name = el("input", { type: "text", value: entry.name, maxlength: "40", autocomplete: "off" });
    const tagline = category === "dealers" ? el("input", { type: "text", value: entry.tagline, maxlength: "120", autocomplete: "off" }) : null;
    const context = area(3, entry.context);
    const intro = area(2, entry.phoneIntro, "Hey, it is me from the floor. Save this number.");
    const texts = area(3, textsToLines(entry.phoneTexts ?? []), "How are the tables? :: Warm. Come down.");
    const done = (message) => { persist(); showStatus(message); goBack(); };
    return el("div", { className: "resort" }, [
      heading(entry.name, roleText(entry)),
      el("form", { className: "panel staff-form", onsubmit: (e) => {
        e.preventDefault();
        updateStaffOverride(ctx.session, category, staffId, {
          name: name.value, ...(tagline ? { tagline: tagline.value } : {}), context: context.value, phoneIntro: intro.value, phoneTexts: linesToTexts(texts.value),
        });
        done(`Saved ${name.value.trim() || entry.name}.`);
      } }, [
        el("div", { className: "staff-form__face" }, [portrait(entry, 288)]),
        el("div", {}, [
          field("name", "Name", "", name),
          tagline ? field("tagline", "What they say at the table", "", tagline) : null,
          field("context", "Their story", "", context),
          field("intro", "First text when they join your phone", "", intro),
          field("texts", "Things you can text them", "One to a line: what you say, two colons, what they answer.", texts),
          el("div", { className: "action-bar" }, [
            el("button", { type: "submit", className: "btn primary", textContent: "Save" }),
            entry.customized ? el("button", { type: "button", className: "btn", textContent: "Put them back", onclick: () => { clearStaffOverride(ctx.session, category, staffId); done("Back to their old self."); } }) : null,
          ]),
        ]),
      ]),
      choices([], BACK),
    ]);
  }

  return { "staff-manifest": renderStaffManifest, "staff-manifest-edit": renderStaffManifestEdit, stats: renderStats };
}
