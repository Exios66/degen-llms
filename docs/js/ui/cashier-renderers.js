/** The cage and the offshore account: chips in and out, transfers, bills and statements. */
import {
  BANK_RESORT_PURCHASES, OUTSIDE_EXPENSE_GROUPS, buyInForSession, cashOutToBank, ensureBank, expenseCategoryLabel,
  expenseGroupById, fundBankFromOutside, payBankExpense, purchaseBankResortItem, renameBankAccount, resortPurchaseAvailable,
} from "../bank-account.js";
import { BUY_CHIPS_MAX, bankWithdrawMaxForSession, cashOutMaxForSession } from "../chip-limits.js";
import { fmtChips } from "../core.js";
import { tierForWagered } from "../rewards.js";
import { applyBuyInBonus } from "../archetype-perks.js";
import { sfx } from "../sound.js";
import { counter, chipStacks } from "./cage-counter.js";
import { confirmDialog } from "./dialogs.js";
import { balanceChart, statement } from "./money-charts.js";
import { bankArt, expenseArt } from "./resort-art.js";
import { choices, outcomeNote, paneScreen, paper, priceTag, speaker } from "./resort-kit.js";
import { venueArt } from "./venue-art.js";

const BUNDLE = 500;
const BUY_MIN = 50;
const DEPOSIT_MIN = 50;
const DEPOSIT_MAX = 1_000_000;
/** Entries printed under a chart. */
const LINES = 30;
const GREETING = "Evening. Counting in or counting out?";
const PLACES = {
  casino: "Casino cage", outside: "Your own money", resort: "Resort", cashier: "Cashier", slots: "Slots", holdem: "Hold'em", horse_racing: "Racing",
  trading_desk: "Trading", sportsbook: "Sports book", pit_boss: "Pit boss", gentlemans_club: "The Velvet Ledger", limo: "Limo", rideshare: "Rideshare",
};

export const placeName = (id) => PLACES[id] ?? `${String(id).charAt(0).toUpperCase()}${String(id).slice(1).replaceAll("_", " ")}`;
const cleanText = (text) => String(text ?? "").replaceAll(" — ", ", ");

/** Ledger rows in the shape the charts and statements read. */
export const chipEntries = (session) => session.wallet.transactions.map((tx) => ({
  at: tx.timestamp, text: cleanText(tx.description), place: placeName(tx.activity), amount: tx.amount, value: tx.balanceAfter, after: tx.balanceAfter,
}));
const bankEntries = (session) => ensureBank(session).transactions.map((tx) => ({
  at: tx.timestamp, text: cleanText(tx.description), place: PLACES[tx.category] ?? expenseCategoryLabel(tx.category), amount: tx.amount, value: tx.balanceAfter, after: tx.balanceAfter,
}));

export function buildCashierRenderers(ctx) {
  const { el, banner, chipLine, statusBanner, showStatus, pushView, goBack, render, persist } = ctx;
  const session = () => ctx.session;
  const bank = () => ensureBank(session());
  const BACK = { label: "Back", run: () => goBack() };

  /** What is on the counter: draft amounts, the last slip and what the cashier said. */
  const cage = () => (ctx.runtime.cage ??= { buy: BUNDLE, out: null, source: null, slip: null, words: GREETING, ok: true });
  const heading = (title, line) => el("header", { className: "place-head" }, [banner(title), line ? el("p", { textContent: line }) : null]);
  const tier = () => tierForWagered(session().rewards?.lifetimeWagered ?? 0);

  /* ── The cage ───────────────────────────────────────────────────────── */

  function say(words, ok = true) {
    Object.assign(cage(), { words, ok });
    sfx(ok ? "chips" : "error");
  }

  /** Buy chips and put a slip on the counter. */
  function buy(amount, options) {
    const outcome = buyInForSession(session(), amount, options);
    if (outcome !== "from_bank" && outcome !== "outside_funds") {
      say(`Your account holds ${fmtChips(bank().balance)}. Pay with cash from home, or count out less.`, false);
      render();
      return;
    }
    const bonus = applyBuyInBonus(session(), amount, outcome);
    const from = outcome === "from_bank" ? bank().accountName : "Cash from home";
    cage().slip = {
      title: "Chips purchased",
      rows: [["Chips", amount], bonus ? ["Convention Goer bonus", bonus] : null].filter(Boolean),
      total: ["Chips on you now", session().wallet.balance],
      foot: outcome === "from_bank" ? `Paid from ${from}. ${fmtChips(bank().balance)} left there.` : "Paid with cash from home.",
    };
    say(`Purchased ${fmtChips(amount)} in chips. ${bonus ? `Convention Goer bonus: +${fmtChips(bonus)}. ` : ""}Good luck out there.`);
    persist();
    render();
  }

  function cashOut(amount) {
    if (!cashOutToBank(session(), amount)) {
      say("Those chips are not in front of you.", false);
      render();
      return;
    }
    cage().out = null;
    cage().slip = {
      title: "Chips cashed",
      rows: [["Chips handed in", amount]],
      total: ["Now in your account", bank().balance],
      foot: `Wired to ${bank().accountName}. ${fmtChips(session().wallet.balance)} still in chips.`,
    };
    say(`${fmtChips(amount)} is on its way to ${bank().accountName}.`);
    persist();
    render();
  }

  function slip() {
    const { slip: last } = cage();
    if (last) {
      return paper({
        title: last.title,
        lines: [session().playerName?.trim() || "Guest"],
        rows: last.rows.map(([label, value]) => ({ label, value: fmtChips(value) })),
        totals: [{ label: last.total[0], value: fmtChips(last.total[1]) }],
        foot: last.foot,
      });
    }
    return null;
  }

  function balances() {
    const box = (label, value, note) => el("div", {}, [el("dt", { textContent: label }), el("dd", { textContent: fmtChips(value) }), el("p", { textContent: note })]);
    return el("dl", { className: "purse" }, [
      box("Chips on you", session().wallet.balance, "Yours to play"),
      box(bank().accountName, bank().balance, `${tier().label}: up to ${fmtChips(bankWithdrawMaxForSession(session()))} a transfer`),
    ]);
  }

  /** Where the money for a purchase comes from. */
  function payWith(amount) {
    const wanted = amount ?? 0;
    const covers = bank().balance > 0 && bank().balance >= wanted;
    const chosen = covers && cage().source !== "outside" ? "bank" : "outside";
    const option = (id, label, note, disabled) => el("label", { className: "pay-with" }, [
      el("input", { type: "radio", name: "pay-with", value: id, checked: chosen === id, disabled, onchange: () => { cage().source = id; } }),
      el("span", {}, [label, el("small", { textContent: note })]),
    ]);
    return el("fieldset", { className: "pay-withs" }, [
      el("legend", { className: "sr-only", textContent: "Pay with" }),
      option("bank", `From ${bank().accountName}`, covers ? `${fmtChips(bank().balance)} there` : `Only ${fmtChips(bank().balance)} there`, !covers),
      option("outside", "From home, in cash", "Your own money", false),
    ]);
  }

  function buyPane() {
    const go = el("button", { type: "button", className: "btn primary big" });
    const source = el("div");
    let amount = null;
    go.onclick = () => buy(amount, source.querySelector("input:checked")?.value === "outside" ? { outsideOnly: true } : {});
    const count = counter({
      min: BUY_MIN, max: BUY_CHIPS_MAX, amount: cage().buy, label: "Amount to buy",
      onChange: (value) => {
        amount = value;
        if (value !== null) cage().buy = value;
        go.disabled = value === null;
        go.textContent = value === null ? "Buy chips" : `Buy ${fmtChips(value)}`;
        source.replaceChildren(payWith(value));
      },
    });
    return [count, source, el("div", { className: "action-bar" }, [go])];
  }

  function outPane() {
    const max = cashOutMaxForSession(session());
    if (max < 1) return [el("p", { className: "outcome is-idle", textContent: "You have no chips to cash out. Buy some first, or go and win some." })];
    const go = el("button", { type: "button", className: "btn primary big" });
    let amount = null;
    go.onclick = () => cashOut(amount);
    const count = counter({
      min: 1, max, amount: Math.min(cage().out ?? max, max), label: "Amount to cash out",
      onChange: (value) => {
        amount = value;
        if (value !== null) cage().out = value;
        go.disabled = value === null;
        go.textContent = value === null ? "Cash out" : `Cash out ${fmtChips(value)}`;
      },
    });
    return [count, el("p", { className: "dim", textContent: `The wire goes to ${bank().accountName}. There is no fee.` }), el("div", { className: "action-bar" }, [go])];
  }

  function cageScreen(view, start) {
    return () => {
      cage().mode = start ?? cage().mode ?? "buy";
      return paneScreen(ctx.runtime, view, (pane) => {
        let mode = cage().mode;
        const tab = (id, label) => el("button", { type: "button", role: "tab", "aria-selected": String(mode === id), textContent: label, onclick: () => { mode = cage().mode = id; sfx("click"); render(); } });
        const clerk = speaker("cashier_carmen", "Carmen, at the cage", cage().words);
        return el("div", { className: "resort" }, [
          pane(statusBanner),
          el("header", { className: "cage-head" }, [
            el("img", { src: venueArt("cage"), alt: "" }),
            el("div", { className: "cage-head__body" }, [banner("Cashier"), clerk]),
          ]),
          chipLine(),
          el("div", { className: "cage-columns" }, [
            el("section", { className: "panel cage-window" }, [
              pane(() => el("div", { className: "tabs", role: "tablist", "aria-label": "At the window" }, [tab("buy", "Buy chips"), tab("out", "Cash out")])),
              pane(() => { clerk.say(cage().words, cage().ok); return mode === "buy" ? buyPane() : outPane(); }),
            ]),
            pane(() => [balances(), slip()], { className: "cage-side" }),
          ]),
          choices([
            { label: `Buy chips ($${BUNDLE} bundle)`, note: "The quick way in", run: () => buy(BUNDLE, cage().source === "outside" ? { outsideOnly: true } : { useOutsideFunds: true }) },
            { label: "Chip ledger", note: "Every bet, win and bill", run: () => pushView("cashier-ledger") },
            { label: "Offshore account", note: "Transfers, bills and privileges", run: () => pushView("bank-account") },
          ], BACK),
        ]);
      });
    };
  }

  function renderCashierLedger() {
    const entries = chipEntries(session());
    const { archived } = session().wallet;
    return el("div", { className: "resort" }, [
      heading("Chip ledger", "Every chip that has crossed the felt, the bar and the front desk."), chipLine(),
      el("section", { className: "panel" }, [balanceChart(entries, { title: "Chips on you", now: session().wallet.balance, adds: "Every bet, win, drink and dinner adds a point." })]),
      statement(entries.slice(-LINES), "Nothing yet. The first bet writes the first line."),
      entries.length > LINES || archived.count ? el("p", { className: "dim", textContent: `Showing the last ${Math.min(LINES, entries.length)} of ${(entries.length + archived.count).toLocaleString("en-US")} entries.` }) : null,
      choices([], BACK),
    ]);
  }

  /* ── Offshore account ───────────────────────────────────────────────── */

  /** A steady account number, made from the player's name. */
  function accountNumber() {
    const seed = [...(session().playerName ?? "Guest")].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) % 100_000_000, 7);
    const digits = String(seed).padStart(8, "0");
    return `KY 04 ${digits.slice(0, 4)} ${digits.slice(4)}`;
  }

  function bankCard() {
    return el("section", { className: "bank-card", "aria-label": "Account" }, [
      el("div", { className: "bank-card__chip", innerHTML: bankArt() }),
      el("p", { className: "bank-card__balance", textContent: fmtChips(bank().balance) }),
      el("p", { className: "bank-card__name", textContent: bank().accountName }),
      el("p", { className: "bank-card__no", textContent: `${accountNumber()}, ${session().playerName?.trim() || "Guest"}` }),
    ]);
  }

  function renderBankAccount() {
    const entries = bankEntries(session());
    return el("div", { className: "resort" }, [
      statusBanner(),
      heading("Offshore account", "Winnings that are parked here cannot be bet by accident."), chipLine(),
      el("div", { className: "bank-top" }, [bankCard(), el("section", { className: "panel" }, [balanceChart(entries, { title: "Account balance", now: bank().balance, adds: "Every deposit, cash-out and bill adds a point." })])]),
      choices([
        { label: "Deposit outside funds", note: "Your own money, wired in", run: () => pushView("bank-deposit") },
        { label: "Cash out chips", note: "From your pocket to the account", run: () => pushView("cashier-cashout") },
        { label: "Life and business", note: "Bills that do not care how the night went", run: () => pushView("bank-expense-groups") },
        { label: "Resort privileges", note: "Doors, floats and favours", run: () => pushView("bank-resort") },
        { label: "Statement", note: `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`, run: () => pushView("bank-ledger") },
        { label: "Rename account", note: "It can be called anything", run: () => pushView("bank-rename") },
      ], BACK),
      entries.length ? el("h2", { textContent: "Latest" }) : null,
      entries.length ? statement(entries.slice(-5), "") : null,
    ]);
  }

  function renderBankDeposit() {
    const go = el("button", { type: "button", className: "btn primary big" });
    let amount = null;
    go.onclick = () => {
      fundBankFromOutside(session(), amount);
      sfx("register");
      persist();
      showStatus(`Deposited ${fmtChips(amount)}. Your account holds ${fmtChips(bank().balance)}.`);
      goBack();
    };
    return el("div", { className: "resort" }, [
      heading("Deposit", "Your own money, wired in from home. It buys chips whenever you like."), chipLine(),
      el("section", { className: "panel cage-window" }, [
        counter({
          min: DEPOSIT_MIN, max: DEPOSIT_MAX, amount: 500, label: "Amount to deposit",
          onChange: (value) => {
            amount = value;
            go.disabled = value === null;
            go.textContent = value === null ? "Deposit" : `Deposit ${fmtChips(value)}`;
          },
        }),
        el("div", { className: "action-bar" }, [go]),
      ]),
      choices([], BACK),
    ]);
  }

  function emptyAccount(title) {
    return el("div", { className: "resort" }, [
      heading(title), chipLine(),
      outcomeNote(null, "Your account is empty. Cash out some chips or wire money in first."),
      choices([{ label: "Deposit outside funds", run: () => pushView("bank-deposit") }, { label: "Cash out chips", run: () => pushView("cashier-cashout") }], BACK),
    ]);
  }

  /** @param {{ art: string, label: string, note: string, run: () => void }[]} tiles */
  const tiles = (items) => el("ul", { className: "bill-tiles menu-list" }, items.map((item, i) => el("li", {}, [el("button", { type: "button", className: "menu-btn", onclick: item.run }, [
    el("span", { className: "bill-tiles__art", innerHTML: item.art }),
    el("span", { className: "num", textContent: `${i + 1}` }),
    el("strong", { textContent: item.label }), el("small", { textContent: item.note }),
  ])])));

  function renderBankExpenseGroups() {
    if (bank().balance <= 0) return emptyAccount("Life and business");
    return el("div", { className: "resort" }, [
      statusBanner(), heading("Life and business", "The world outside keeps sending invoices."), chipLine(),
      tiles(OUTSIDE_EXPENSE_GROUPS.map((group) => ({
        art: expenseArt(group.id), label: group.label, note: group.blurb,
        run: () => { ctx.runtime.bankExpenseGroupId = group.id; pushView("bank-expense"); },
      }))),
      choices([], BACK),
    ]);
  }

  function renderBankExpense() {
    const group = expenseGroupById(ctx.runtime.bankExpenseGroupId) ?? OUTSIDE_EXPENSE_GROUPS[0];
    if (bank().balance <= 0) return emptyAccount(group.label);
    const cap = Math.min(bank().balance, bankWithdrawMaxForSession(session()));
    const go = el("button", { type: "button", className: "btn primary big" });
    const memo = el("input", { id: "bill-memo", type: "text", maxlength: "60", autocomplete: "off", placeholder: "Invoice 14, or an apology" });
    let amount = null;
    go.onclick = () => {
      const category = page.querySelector("input[name=bill-kind]:checked").value;
      const label = expenseCategoryLabel(category);
      const note = memo.value.trim();
      const outcome = payBankExpense(session(), amount, category, note ? `${label}: ${note}` : label);
      if (outcome !== "ok") { showStatus("That payment did not go through. Check the amount against your balance.", "error"); return; }
      sfx("register");
      persist();
      showStatus(`Paid ${fmtChips(amount)} for ${label.toLowerCase()}. Your account holds ${fmtChips(bank().balance)}.`);
      goBack();
    };
    const page = el("div", { className: "resort" }, [
      heading(group.label, group.blurb), chipLine(),
      el("fieldset", { className: "bill-kinds" }, [
        el("legend", { textContent: "What is it for?" }),
        ...group.categories.map(([id, label], i) => el("label", {}, [
          el("input", { type: "radio", name: "bill-kind", value: id, checked: i === 0 }),
          el("span", { className: "bill-tiles__art", innerHTML: expenseArt(id) }), el("span", { textContent: label }),
        ])),
      ]),
      el("section", { className: "panel cage-window" }, [
        counter({
          min: 1, max: cap, amount: Math.min(100, cap), label: "Amount to pay", chips: false,
          onChange: (value) => {
            amount = value;
            go.disabled = value === null;
            go.textContent = value === null ? "Pay" : `Pay ${fmtChips(value)}`;
          },
        }),
        el("div", { className: "form-row" }, [el("label", { for: "bill-memo", textContent: "A note for the statement, if you like" }), memo]),
        el("div", { className: "action-bar" }, [go, el("p", { className: "dim", textContent: `${fmtChips(bank().balance)} in the account. ${tier().label} members can move ${fmtChips(bankWithdrawMaxForSession(session()))} at a time.` })]),
      ]),
      choices([], BACK),
    ]);
    return page;
  }

  async function buyPrivilege(item) {
    const yes = await confirmDialog({ title: `${item.label}?`, text: `${fmtChips(item.cost)} from ${bank().accountName}. ${item.blurb}`, confirm: "Buy it", cancel: "Not now" });
    if (!yes) return;
    const outcome = purchaseBankResortItem(session(), item.id);
    const ok = outcome === "ok";
    sfx(ok ? "unlock" : "error");
    persist();
    showStatus(ok ? `${item.label}: done. Your account holds ${fmtChips(bank().balance)}.` : resortPurchaseAvailable(session(), item).reason ?? "That one is not for sale today.", ok ? "success" : "error");
    render();
  }

  function privilegeCard(item) {
    const gate = resortPurchaseAvailable(session(), item);
    return el("li", { className: "goods" }, [
      item.kind === "chips"
        ? el("div", { className: "goods__art goods__art--chips" }, [chipStacks(item.amount, { roomy: false })])
        : el("div", { className: "goods__art", innerHTML: expenseArt(item.id) }),
      el("div", { className: "goods__body" }, [el("h3", { textContent: item.label }), el("p", { textContent: item.blurb }), gate.ok ? null : el("p", { className: "goods__tag", textContent: gate.reason })]),
      el("div", { className: "goods__buy" }, [
        priceTag(item.cost),
        el("button", { type: "button", className: "btn small primary", textContent: "Buy", disabled: !gate.ok, "aria-label": `Buy: ${item.label}`, onclick: () => buyPrivilege(item) }),
      ]),
    ]);
  }

  function renderBankResort() {
    if (bank().balance <= 0) return emptyAccount("Resort privileges");
    return el("div", { className: "resort" }, [
      statusBanner(), heading("Resort privileges", "Paid from the account, so the chips in your pocket stay put."), chipLine(),
      el("ul", { className: "goods-grid" }, BANK_RESORT_PURCHASES.map(privilegeCard)),
      choices([], BACK),
    ]);
  }

  function renderBankRename() {
    const input = el("input", { id: "account-name", type: "text", maxlength: "40", autocomplete: "off", value: bank().accountName });
    const problem = el("p", { className: "error", role: "alert" });
    return el("div", { className: "resort" }, [
      heading("Name the account", "It appears on every slip and statement."), chipLine(),
      el("form", { className: "panel", onsubmit: (e) => {
        e.preventDefault();
        if (!input.value.trim()) { problem.textContent = "Give it a name first."; return; }
        renameBankAccount(session(), input.value);
        persist();
        showStatus(`The account is now called ${bank().accountName}.`);
        goBack();
      } }, [
        el("div", { className: "form-row" }, [el("label", { for: "account-name", textContent: "Account name" }), input]), problem,
        el("div", { className: "action-bar" }, [el("button", { type: "submit", className: "btn primary", textContent: "Save the name" })]),
      ]),
      choices([], BACK),
    ]);
  }

  function renderBankLedger() {
    const entries = bankEntries(session());
    return el("div", { className: "resort" }, [
      heading("Statement", `${bank().accountName}, ${accountNumber()}`), chipLine(),
      el("section", { className: "panel" }, [balanceChart(entries, { title: "Account balance", now: bank().balance, adds: "Every deposit, cash-out and bill adds a point." })]),
      statement(entries.slice(-LINES), "Nothing has moved yet."), choices([], BACK),
    ]);
  }

  return {
    cashier: cageScreen("cashier"),
    "cashier-buy": cageScreen("cashier-buy", "buy"),
    "cashier-cashout": cageScreen("cashier-cashout", "out"),
    "cashier-ledger": renderCashierLedger,
    "bank-account": renderBankAccount,
    "bank-deposit": renderBankDeposit,
    "bank-expense-groups": renderBankExpenseGroups,
    "bank-expense": renderBankExpense,
    "bank-resort": renderBankResort,
    "bank-rename": renderBankRename,
    "bank-ledger": renderBankLedger,
  };
}
