/** The bar along the top of the casino: time, club tier, bank, chips, system. */
import { fmtChips } from "../core.js";
import { ensureBank } from "../bank-account.js";
import { casinoDisplayName } from "../strip-destinations.js";
import { nextTier, TIERS, totalWageredFromWallet } from "../rewards.js";
import { getSetting, setSetting, onSettingChange } from "../settings.js";
import { iconSvg } from "./icons.js";
import { countTo } from "./table-kit.js";
import { el } from "./shell.js";
import { getWorldPhase, resortClockText } from "../world-cycle.js";

const VEGAS = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "2-digit" });

/**
 * @param {HTMLElement} root
 * @param {{ onHome: () => void, onBank: () => void, onTier: () => void, onMenu: (tab?: string) => void }} actions
 */
export function createHud(root, { onHome, onBank, onTier, onMenu }) {
  const amount = el("span", { "aria-hidden": "true" });
  const spoken = el("span", { className: "sr-only chip-line" });
  const chips = el("span", { className: "hud__stat hud__chips" }, [el("span", { innerHTML: iconSvg("chip"), style: "width:20px;height:20px" }), amount, spoken]);
  const clock = el("span", { className: "hud__stat hud__time" });
  const tier = el("button", { type: "button", className: "hud__stat hud__tier", onclick: onTier });
  const bank = el("button", { type: "button", className: "hud__stat hud__bank", onclick: onBank, title: "Offshore account" });
  const mute = el("button", { type: "button", className: "icon-btn", onclick: () => setSetting("muted", !getSetting("muted")) });
  const paintMute = () => {
    mute.innerHTML = iconSvg(getSetting("muted") ? "mute" : "sound");
    mute.setAttribute("aria-label", getSetting("muted") ? "Turn sound on" : "Turn sound off");
  };
  const name = el("span");
  root.replaceChildren(
    el("button", { type: "button", className: "hud__brand", title: "Back to the lobby", onclick: onHome }, [el("span", { className: "hud__home", innerHTML: iconSvg("home") }), name]),
    clock, tier, bank, chips, mute,
    el("button", { type: "button", className: "icon-btn hud__trophies", "aria-label": "Achievements", innerHTML: iconSvg("trophy"), onclick: () => onMenu("achievements") }),
    el("button", { type: "button", className: "icon-btn", "aria-label": "Options", innerHTML: iconSvg("gear"), onclick: () => onMenu("options") }),
  );
  paintMute();
  onSettingChange(paintMute);

  let last = null;
  let guest = null;
  const tick = () => {
    if (!guest) return;
    const now = resortClockText(guest);
    if (clock.textContent === now) return;
    clock.textContent = now;
    clock.title = `${getWorldPhase(guest).label} at the resort. In Las Vegas it is ${VEGAS.format(new Date())}.`;
  };
  return {
    /** Move the clock on and nothing else: a table may be holding a result back. */
    tick,
    show(visible) {
      root.hidden = !visible;
      document.documentElement.style.setProperty("--hud-h", visible ? "60px" : "0px");
      if (!visible) last = null;
    },
    sync(session) {
      guest = session;
      const balance = session.wallet.balance;
      spoken.textContent = `Floor chips: ${fmtChips(balance)}`;
      if (last != null && last !== balance) {
        countTo(amount, last, balance);
        chips.classList.remove("is-up", "is-down");
        void chips.offsetWidth;
        chips.classList.add(balance > last ? "is-up" : "is-down");
      } else if (last == null) amount.textContent = fmtChips(balance);
      last = balance;
      name.textContent = casinoDisplayName(session);
      tick();
      const account = ensureBank(session);
      bank.innerHTML = `<span style="width:18px;height:18px">${iconSvg("bank")}</span>${fmtChips(account.balance)}`;
      bank.setAttribute("aria-label", `${account.accountName}: ${fmtChips(account.balance)}`);
      const wagered = Math.max(session.rewards?.lifetimeWagered ?? 0, totalWageredFromWallet(session.wallet));
      const now = TIERS.find((t) => t.id === session.rewards?.tier) ?? TIERS[0];
      const next = nextTier(now.id);
      tier.replaceChildren(el("span", { style: "width:18px;height:18px", innerHTML: iconSvg("star") }), now.label);
      tier.title = next ? `${fmtChips(Math.max(0, next.minWagered - wagered))} more in play to reach ${next.label}` : "Top tier";
    },
  };
}
