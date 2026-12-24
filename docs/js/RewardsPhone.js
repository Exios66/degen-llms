/** The members' club phone: status, comps, offers, your room, and everyone you have met. Used in the casino and on the walk. */
import { RewardsTracker, tierForWagered } from "./rewards.js";
import { upgradeRoom, extendStay } from "./hotel.js";
import { endCall, formatMessageTime, getPhoneSettings, markThreadRead, onIntoxicationChange, phoneUnreadCount, syncContactIntros } from "./phone-contacts.js";
import { phoneAudio } from "./phone-audio.js";
import { contactFace, phoneGlyph, tabIcon } from "./phone-art.js";
import { PHONE_SCREENS } from "./phone-screens.js";
import { CHAT_SCREENS } from "./phone-chat.js";
import { reducedMotion } from "./settings.js";
import { modalOpen } from "./ui/dialogs.js";
import { stepIn } from "./ui/page-cover.js";
import { iconSvg } from "./ui/icons.js";
import { el } from "./ui/shell.js";

const SCREENS = { ...PHONE_SCREENS, ...CHAT_SCREENS };
/** Tab, label, and the screens that belong to it. */
const TABS = [
  ["home", "Home", ["home", "comps", "offers", "perks", "sounds"]],
  ["connect", "Connect", ["connect", "thread", "call"]],
  ["reservation", "Room", ["reservation"]],
  ["inbox", "Inbox", ["inbox"]],
  ["card", "Card", ["card"]],
];
const PARENT = { comps: "home", offers: "home", perks: "home", sounds: "home", thread: "connect", call: "thread" };
const TOAST_MS = 5200;
const TOASTS_AT_ONCE = 3;
/** With the phone in hand, one short message at a time is enough. */
const OPEN_TOAST_MS = 3000;

export class RewardsPhone {
  /**
   * @param {HTMLElement} mountRoot
   * @param {import("./core.js").PlayerSession} session
   * @param {{ onPersist?: () => void, onTierPromoted?: (tierId: string) => void, compact?: boolean, onOpenStripTravel?: () => void }} [options]
   */
  constructor(mountRoot, session, { onPersist = () => {}, onTierPromoted = () => {}, compact = false, onOpenStripTravel = null } = {}) {
    this.root = mountRoot;
    this.session = session;
    this.onPersist = onPersist;
    this.onTierPromoted = onTierPromoted;
    this.onOpenStripTravel = onOpenStripTravel;
    this.compact = compact;
    this.tracker = new RewardsTracker(session, {
      onNotify: (note) => this._showToast(note),
      onTierPromoted: (tierId) => this.onTierPromoted(tierId),
    });
    this._open = false;
    this._screen = "home";
    this._threadContactId = null;
    this._callContactId = null;
    this._callConnectTimer = null;
    this._faces = new Map();
    this._onKey = (e) => this._handleKey(e);
    this.tracker.ensureRewards();
    this.tracker.syncFromWallet();
    phoneAudio.bindSettings(() => getPhoneSettings(this.session));
    this._renderChrome();
  }

  sync() {
    this.tracker.syncFromWallet();
    this._updateBadge();
    if (this._open && this._signature() !== this._drawn) this._renderScreen();
  }

  toggle() {
    if (this._open) this.close();
    else this.open();
  }

  open(screen = "home") {
    if (!SCREENS[screen]) screen = "home";
    if (screen !== "thread" && screen !== "call") {
      this._clearCallUi();
      this._threadContactId = null;
    }
    this._screen = screen;
    this._show();
  }

  openConnect(contactId = null) {
    this._clearCallUi();
    this._threadContactId = contactId;
    this._screen = contactId ? "thread" : "connect";
    if (contactId) markThreadRead(this.session, contactId);
    this._show();
    this.onPersist();
  }

  openReservation() {
    this.open("reservation");
  }

  _show() {
    phoneAudio.unlock();
    const wasOpen = this._open;
    this._open = true;
    this.tracker.syncFromWallet();
    syncContactIntros(this.session);
    if (onIntoxicationChange(this.session)) {
      phoneAudio.smsReceive();
      this.onPersist();
    }
    this._phoneEl.hidden = false;
    this.root.classList.add("is-open");
    this._fab.setAttribute("aria-expanded", "true");
    if (!wasOpen) {
      this._toasts.replaceChildren();
      this._returnFocus = document.activeElement;
      document.addEventListener("keydown", this._onKey, true);
      this._phoneEl.classList.toggle("is-arriving", !reducedMotion());
    }
    this._renderScreen();
    this._updateBadge();
    if (!wasOpen) {
      this._phoneEl.focus({ preventScroll: true });
      stepIn();
    }
  }

  close() {
    this._clearCallUi();
    phoneAudio.stopLoops();
    if (!this._open) return;
    this._open = false;
    document.removeEventListener("keydown", this._onKey, true);
    this._phoneEl.hidden = true;
    this.root.classList.remove("is-open");
    this._fab.setAttribute("aria-expanded", "false");
    const back = this._returnFocus?.isConnected && this._returnFocus !== document.body ? this._returnFocus : null;
    this._returnFocus = null;
    back?.focus?.({ preventScroll: true });
  }

  destroy() {
    this.close();
    this.root.replaceChildren();
  }

  isOpen() {
    return this._open;
  }

  /* For the screens */

  /** A contact's portrait. Each is painted once, then moved from screen to screen. */
  face(contact) {
    if (!this._faces.has(contact.id)) this._faces.set(contact.id, contactFace(contact));
    return this._faces.get(contact.id);
  }

  /** Where Back leads. A call to a stranger has no thread to go back to. */
  _parent() {
    return this._screen === "call" && !this._threadContactId ? "connect" : PARENT[this._screen];
  }

  /** Move to another screen, hanging up if that leaves a call. */
  _go(screen) {
    if (this._callContactId && screen !== "call") {
      phoneAudio.hangup();
      this._clearCallUi();
      this.onPersist();
    }
    this._screen = screen;
    this._renderScreen();
  }

  /** Save, then redraw what changed. */
  _changed() {
    this.onPersist();
    if (this._open) this._renderScreen();
    this._updateBadge();
  }

  /** What a call or a text needs from the hotel. */
  _phoneEffectHooks() {
    return {
      redeemComp: (id) => this.tracker.redeemComp(id),
      upgradeRoom: (target) => upgradeRoom(this.session, target, this.tracker),
      extendStay: (nights) => extendStay(this.session, nights, this.tracker),
    };
  }

  _clearCallUi() {
    clearTimeout(this._callConnectTimer);
    this._callConnectTimer = null;
    if (this._callContactId) endCall(this.session, this._callContactId);
    this._callContactId = null;
  }

  /** A driver was booked from the phone: hand over to the ride screen. */
  _flushStripDispatchPending() {
    const travel = this.session.stripTravel;
    if (!travel?.openDispatchPending || typeof this.onOpenStripTravel !== "function") return;
    travel.openDispatchPending = false;
    this.onPersist();
    this.close();
    this.onOpenStripTravel();
  }

  /** @param {{ title: string, body?: string, sms?: boolean }} note */
  _showToast(note) {
    if (!this._toasts) return;
    const toast = el("button", { type: "button", className: "rewards-toast" }, [
      el("span", { className: "rewards-toast__icon", innerHTML: iconSvg(note.sms ? "phone" : "star") }),
      el("span", { className: "rewards-toast__words" }, [el("strong", { textContent: note.title }), note.body ? el("span", { textContent: note.body }) : null]),
    ]);
    const dismiss = () => { clearTimeout(timer); toast.remove(); };
    const timer = setTimeout(dismiss, this._open ? OPEN_TOAST_MS : TOAST_MS);
    toast.onclick = () => { dismiss(); if (!this._open) this.open(note.sms ? "connect" : "inbox"); };
    if (this._open) this._clearTheHeader();
    this._toasts.append(toast);
    while (this._toasts.children.length > (this._open ? 1 : TOASTS_AT_ONCE)) this._toasts.firstChild.remove();
    phoneAudio.smsReceive();
    this._updateBadge();
  }

  /** Messages hang below the title bar, so Back and Close stay in reach. How far down that is depends on the layout. */
  _clearTheHeader() {
    const bar = this._title?.parentElement?.getBoundingClientRect?.();
    if (!bar) return;
    const from = getComputedStyle(this._toasts).position === "fixed" ? 0 : this.root.getBoundingClientRect().top;
    this._toasts.style.setProperty("--below-bar", `${Math.round(bar.bottom - from + 6)}px`);
  }

  /* The body of the phone */

  _renderChrome() {
    this.root.className = `rewards-phone-root${this.compact ? " compact" : ""}`;
    this._badge = el("span", { className: "rewards-badge", hidden: "" });
    this._fab = el("button", { type: "button", className: "rewards-phone-fab", title: "Your phone (P)", "aria-expanded": "false", onclick: () => this.toggle() }, [
      el("span", { className: "rewards-phone-fab__glyph", innerHTML: phoneGlyph() }), this._badge,
    ]);
    this._toasts = el("div", { className: "rewards-toasts", role: "status" });
    this._clock = el("span", { className: "rewards-clock" });
    this._title = el("h2", { className: "rewards-lcd-header" });
    this._backSlot = el("div", { className: "rewards-lcd-back" });
    this._body = el("div", { className: "rewards-lcd-body" });
    this._tabs = TABS.map(([id, label]) => el("button", { type: "button", className: "rewards-tab", onclick: () => this._go(id) }, [el("span", { innerHTML: tabIcon(id) }), label]));
    this._lcd = el("div", { className: "rewards-lcd" }, [
      el("div", { className: "rewards-status-bar", "aria-hidden": "true" }, [this._clock, el("i"), el("span", { className: "rewards-bars" }, [el("i"), el("i"), el("i"), el("i")])]),
      el("header", { className: "rewards-lcd-top" }, [
        this._backSlot, this._title,
        el("div", { className: "rewards-lcd-close" }, [el("button", { type: "button", textContent: "Close", onclick: () => this.close() })]),
      ]),
      this._body,
      el("nav", { className: "rewards-lcd-nav", "aria-label": "Phone" }, this._tabs),
    ]);
    this._phoneEl = el("div", { className: "rewards-phone", role: "dialog", "aria-label": "Your phone", tabindex: "-1", hidden: "" }, [
      el("div", { className: "rewards-phone-shell" }, [this._lcd]),
    ]);
    this.root.replaceChildren(this._fab, this._phoneEl, this._toasts);
    this._updateBadge();
  }

  _updateBadge() {
    const count = this.tracker.unreadCount() + phoneUnreadCount(this.session);
    this._badge.textContent = count > 99 ? "99+" : String(count);
    this._badge.hidden = count === 0;
    this._fab.setAttribute("aria-label", count ? `Your phone, ${count} unread` : "Your phone");
  }

  /** Everything the open screen could be showing. sync() only redraws when this moves. */
  _signature() {
    return JSON.stringify([this._screen, this._threadContactId, this._callContactId, this.session.wallet.balance, this.session.rewards, this.session.hotel, this.session.dining, this.session.poolComplex?.cabanaDay]);
  }

  _renderScreen() {
    const same = this._drawnScreen === `${this._screen}:${this._threadContactId ?? ""}`;
    const scroll = same ? this._body.scrollTop : 0;
    const focused = same && this._lcd.contains(document.activeElement) ? document.activeElement : null;
    const label = focused?.textContent;
    const tier = tierForWagered(this.tracker.ensureRewards().lifetimeWagered);
    const screen = SCREENS[this._screen];
    const { title, content, atEnd = false } = screen(this);
    const parent = this._parent();
    this._lcd.className = `rewards-lcd rewards-tier-${tier.id} rewards-screen-${this._screen}`;
    this._clock.textContent = formatMessageTime(new Date());
    this._title.textContent = title;
    this._backSlot.replaceChildren(...(parent ? [el("button", { type: "button", "aria-label": "Back", innerHTML: iconSvg("back"), onclick: () => this._go(parent) })] : []));
    this._body.replaceChildren(...content.flat(2).filter(Boolean));
    TABS.forEach(([, , screens], i) => {
      this._tabs[i].classList.toggle("active", screens.includes(this._screen));
      if (screens.includes(this._screen)) this._tabs[i].setAttribute("aria-current", "page");
      else this._tabs[i].removeAttribute("aria-current");
    });
    this._body.scrollTop = atEnd ? this._body.scrollHeight : scroll;
    if (focused && !focused.isConnected) {
      const match = [...this._body.querySelectorAll("button:not(:disabled)")].find((node) => node.textContent === label);
      (match ?? this._phoneEl).focus({ preventScroll: true });
    }
    this._drawnScreen = `${this._screen}:${this._threadContactId ?? ""}`;
    this._drawn = this._signature();
  }

  /** Esc goes back, then away. Number keys pick the numbered replies. */
  _handleKey(e) {
    if (modalOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Tab") { this._keepFocus(e); return; }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      const parent = this._parent();
      if (parent) this._go(parent); else this.close();
      return;
    }
    if (e.repeat || !/^[1-9]$/.test(e.key)) return;
    const reply = this._body.querySelectorAll("[data-reply]")[Number(e.key) - 1];
    if (!reply || reply.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    reply.click();
  }

  _keepFocus(e) {
    const stops = [...this._lcd.querySelectorAll("button:not(:disabled)")].filter((node) => node.offsetParent !== null);
    const [first, last] = [stops[0], stops.at(-1)];
    const here = document.activeElement;
    if (!first) return;
    if (!this._lcd.contains(here)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && here === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && here === last) { e.preventDefault(); first.focus(); }
  }
}
