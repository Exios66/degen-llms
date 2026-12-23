/** Off the tables: the casino floor's doors, the shops, your bag, the bars and the spa. */
import {
  MALL_NAME, MALL_TAGLINE, FLAGSHIP_DESIGNER_STORES, MANDALAY_PLACE_STORES, WEAR_SLOTS, MOODS, GLOWING_SHOP_DISCOUNT,
  ensureAmenities, purchaseShopItem, sellShopItem, toggleItem, useShopItem, listPurchasedItems, isInUse, itemDetails,
  resaleValue, shopDiscount, shopPrice, storeSet, activeMoods, hasMood, barForDrink, getStoreById,
} from "./casino-amenities.js";
import { SPA_CARD_SIZE, SPA_TREATMENTS, QUIET_TEA, bookTreatment, pourTea, spaDiscount, spaQuote, teaPoured } from "./spa.js";
import { BAR_VENUES, canEnterBarVenue, ensureBar, getBarVenueById } from "./bar.js";
import { getIntoxicationLevel } from "./intoxication-effects.js";
import { fmtChips } from "./core.js";
import { highLimitSalonChipMin } from "./venues.js";
import { sfx } from "./sound.js";
import { barShelf, spaScene } from "./ui/resort-art.js";
import { choices, outcomeNote, paneScreen, priceTag, speaker } from "./ui/resort-kit.js";
import { productArt } from "./ui/shop-art.js";
import { confirmDialog, toast } from "./ui/dialogs.js";
import { fly } from "./ui/table-kit.js";
import { venueArt } from "./ui/venue-art.js";

/** Awning and window colour of each shop. */
const STORE_COLORS = {
  gucci_flagship: ["#1f6b4a", "#e2ac4a"], louis_vuitton_flagship: ["#7a5230", "#f0c987"], prada_flagship: ["#34303c", "#e4ddd2"], tom_ford_flagship: ["#4a1c26", "#e2ac4a"],
  rolex_boutique: ["#14573c", "#e2ac4a"], tiffany_co: ["#4fb9b1", "#f4fffd"], lik_fine_art: ["#34406e", "#f1e2b8"], lush: ["#2f7a46", "#ffd98a"],
  ron_jon: ["#e0613f", "#ffd98a"], flip_flop_shops: ["#d07a2a", "#d8fff6"], beauty_avenue: ["#b8466f", "#ffd9e6"], guinness_store: ["#2a2226", "#f1e2b8"],
  nike_mandalay: ["#c8402f", "#ffffff"], house_of_blues_store: ["#31458f", "#ffd98a"], surf_city: ["#2787a5", "#ffd98a"], mandalay_souvenirs: ["#a06e23", "#fff0cd"],
};
/** Neon and glass colour of each bar. */
const BAR_COLORS = {
  eyecandy: ["#f7669a", "#8ee9df"], big_chill: ["#58c8f0", "#ff8f7a"], rhythm_riiffs: ["#e2864a", "#ffd98a"], betty_bar: ["#ff7a5c", "#c98a2a"],
  skyfall_lounge: ["#9a8cf0", "#ffd98a"], velvet_ledger: ["#d8365a", "#e2ac4a"], pool_beach_club: ["#34c3bf", "#ffb84a"], foundation_room: ["#b48a4a", "#7a1f34"],
};
const plain = (text) => text.replaceAll(" — ", ", ");
/** A purchase this large asks first. */
const ASK_FROM = 1000;

/** @param {object} ctx host context */
export function buildAmenitiesRenderers(ctx) {
  const { pushView, goBack, persist, render, el, banner, chipLine, statusBanner, showStatus } = ctx;

  function session() {
    return ctx.session;
  }
  const heading = (title, line, extra = null) => el("header", { className: "place-head place-head--row" }, [
    el("div", {}, [banner(title), line ? el("p", { textContent: line }) : null]), extra,
  ]);
  const BACK = { label: "Back", run: goBack };

  /* ── Casino floor ───────────────────────────────────────────────────── */

  function openOverlay(overlay, name, ...args) {
    if (!overlay) { showStatus(`The ${name} is not open yet. Try again in a moment.`, "error"); return; }
    overlay.setSession(session());
    overlay.open(...args);
  }

  function openPool() {
    if (typeof ctx.openPoolComplexVisual === "function" && ctx.openPoolComplexVisual("hub")) return;
    pushView("pool-complex");
  }

  function door(number, { label, text, art, run, tag }) {
    return el("li", {}, [el("button", { type: "button", className: "menu-btn venue-card", onclick: () => { sfx("click"); run(); } }, [
      el("img", { className: "venue-card__art", src: venueArt(art), alt: "", loading: number > 4 ? "lazy" : "eager", decoding: "async" }),
      number <= 9 ? el("span", { className: "num", textContent: `${number}` }) : null,
      tag ? el("span", { className: "venue-card__tag", textContent: tag }) : null,
      el("span", { className: "venue-card__name", textContent: label }),
      el("span", { className: "venue-card__text", textContent: text }),
    ])]);
  }

  function renderCasinoFloor() {
    return el("div", { className: "resort" }, [
      statusBanner(), heading("Casino Floor", "Everything within reach of the carpet that is not a bet."), chipLine(),
      el("ul", { className: "card-grid place-grid menu-list" }, [
        { label: MALL_NAME, text: "Sixteen shops, a sky bridge and your bag.", art: "shops", run: () => pushView("mall-lobby") },
        { label: "Bars", text: `${BAR_VENUES.length} rooms, each with its own bartender.`, art: "bar", run: () => pushView("bar-select") },
        { label: "Resort dining", text: "Aureole, Border Grill and Stripsteak.", art: "dining", run: () => openOverlay(ctx.diningOverlay, "dining room") },
        { label: "Pool Complex", text: "Mandalay Beach, with waves, cabanas and a lazy river.", art: "pool", run: openPool },
        { label: "Spa", text: "Clear your head and waive tonight's resort fee.", art: "spa", run: () => pushView("spa-menu") },
        { label: "High Limit Salon", text: "A quiet room with a loud minimum.", art: "salon", tag: `${fmtChips(highLimitSalonChipMin(session()))} in chips`, run: () => pushView("high-limit-salon") },
        { label: "Foundation Room", text: "The Noir lounge at the top of the tower.", art: "salon", tag: "Noir tier", run: () => pushView("foundation-room") },
        { label: "Gentleman's Club", text: "The Velvet Ledger keeps no receipts.", art: "club", run: () => pushView("gentlemans-club") },
        { label: "Your bag", text: "Wear it, show it, use it or sell it back.", art: "shops", run: () => pushView("mall-bag") },
      ].map((place, i) => door(i + 1, place))),
      choices([], BACK),
    ]);
  }

  /* ── Shops ──────────────────────────────────────────────────────────── */

  const colors = (store) => STORE_COLORS[store.id];

  function bagButton() {
    const count = listPurchasedItems(session()).length;
    return el("button", { type: "button", className: "bag-btn", "data-label": "bag", "aria-label": `Your bag, ${count} ${count === 1 ? "item" : "items"}`, onclick: () => pushView("mall-bag") }, [
      el("span", { innerHTML: productArt({ art: "tote", color: "#f1e2b8", trim: "#a06e23" }) }), count ? el("b", { textContent: String(count) }) : null, "Your bag",
    ]);
  }

  function perksLine() {
    const off = shopDiscount(session());
    const parts = [
      off ? `You get ${off}% off in every shop` : "What you wear changes prices around the resort",
      hasMood(session(), "glowing") ? `including ${GLOWING_SHOP_DISCOUNT}% for that glow` : null,
    ].filter(Boolean);
    return el("p", { className: "dim", textContent: `${parts.join(", ")}. Buy a whole shop's range and it pays a tenth back, once.` });
  }

  function storefront(store, number) {
    const [awning, trim] = colors(store);
    const set = storeSet(session(), store.id);
    return el("li", {}, [el("button", { type: "button", className: "menu-btn storefront", style: `--awning:${awning};--trim:${trim}`, onclick: () => { sfx("door"); pushView("mall-store", { storeId: store.id }); } }, [
      el("span", { className: "storefront__sign", textContent: store.name }),
      el("span", { className: "storefront__awning", "aria-hidden": "true" }),
      el("span", { className: "storefront__window", innerHTML: store.items.slice(0, 3).map((item) => productArt(itemDetails(item.id))).join("") }),
      number <= 9 ? el("span", { className: "num", textContent: `${number}` }) : null,
      el("span", { className: "storefront__text", textContent: store.tagline }),
      set.owned ? el("span", { className: "storefront__owned", textContent: set.paid ? "Full set" : `${set.owned} of ${set.total} yours` }) : null,
    ])]);
  }

  function renderMallLobby() {
    return el("div", { className: "resort" }, [
      statusBanner(), heading(MALL_NAME, MALL_TAGLINE, bagButton()), chipLine(),
      el("h2", { textContent: "Flagship row, on the casino floor" }),
      el("ul", { className: "store-row menu-list" }, FLAGSHIP_DESIGNER_STORES.map((store, i) => storefront(store, i + 1))),
      el("h2", { textContent: "Mandalay Place, on the sky bridge" }),
      el("ul", { className: "store-row menu-list" }, MANDALAY_PLACE_STORES.map((store, i) => storefront(store, FLAGSHIP_DESIGNER_STORES.length + i + 1))),
      perksLine(), choices([], BACK),
    ]);
  }

  function renderMallZone({ zone }) {
    const flagship = zone === "flagship";
    const stores = flagship ? FLAGSHIP_DESIGNER_STORES : MANDALAY_PLACE_STORES;
    return el("div", { className: "resort" }, [
      statusBanner(),
      heading(flagship ? "Flagship Designer Row" : "Mandalay Place", flagship ? "The doors open straight onto the casino carpet." : "Boutiques on the sky bridge, with the pyramid at the far end.", bagButton()),
      chipLine(), el("ul", { className: "store-row menu-list" }, stores.map((store, i) => storefront(store, i + 1))), perksLine(), choices([], BACK),
    ]);
  }

  async function buy(store, item, button) {
    const price = shopPrice(session(), item.id);
    if (price >= ASK_FROM && session().wallet.balance >= price) {
      const yes = await confirmDialog({ title: `Buy the ${item.name}?`, text: `${fmtChips(price)} in chips. The shop buys it back for ${fmtChips(resaleValue(item.id))}.`, confirm: "Buy it", cancel: "Put it back" });
      if (!yes) return;
    }
    const result = purchaseShopItem(session(), item.id);
    said().shop = { storeId: store.id, ...result };
    persist();
    const root = button.closest(".resort");
    if (result.ok) {
      const parcel = el("span", { className: "parcel", innerHTML: productArt(itemDetails(item.id)) });
      fly(button.closest(".goods"), root.querySelector(".bag-btn"), parcel, { sound: "register" });
      if (result.setBonus) toast({ title: `${store.name}, full set`, text: `${fmtChips(result.setBonus)} back in chips.`, icon: "star", sound: "unlock" });
    } else sfx("error");
    render();
  }

  function shelfItem(store, item) {
    const info = itemDetails(item.id);
    const { purchasedItems, used } = ensureAmenities(session());
    const owned = purchasedItems.includes(item.id) && !used.includes(item.id);
    return el("li", { className: `goods${owned ? " is-owned" : ""}` }, [
      el("div", { className: "goods__art", innerHTML: productArt(info) }),
      el("div", { className: "goods__body" }, [
        el("h3", { textContent: item.name }), el("p", { textContent: item.description }), el("p", { className: "goods__tag", textContent: info.perkText }),
      ]),
      el("div", { className: "goods__buy" }, [
        owned ? el("span", { className: "price", textContent: "Yours" }) : priceTag(shopPrice(session(), item.id), item.price),
        el("button", {
          type: "button", className: `btn small${owned ? "" : " primary"}`, "data-label": item.name, "aria-label": `${owned ? "In your bag" : "Buy"}: ${item.name}`,
          textContent: owned ? "In your bag" : used.includes(item.id) ? "Buy again" : "Buy",
          onclick: (e) => (owned ? pushView("mall-bag") : buy(store, item, e.currentTarget)),
        }),
      ]),
    ]);
  }

  function setMeter(store) {
    const set = storeSet(session(), store.id);
    return el("div", { className: "set-meter" }, [
      el("span", { textContent: set.paid ? `You own the full range. ${fmtChips(set.bonus)} was paid back.` : `${set.owned} of ${set.total} yours. The full range pays ${fmtChips(set.bonus)} back.` }),
      el("span", { className: "meter", style: `--v:${(set.owned / set.total) * 100}%` }, [el("i")]),
    ]);
  }

  /** Last results, kept on screen until the next one. */
  const said = () => ((ctx.runtime ??= {}).amenitiesSaid ??= {});

  function renderMallStore({ storeId }) {
    const store = getStoreById(storeId);
    if (!store) return el("div", { className: "resort" }, [heading("That shop has closed", "Try another door on the row."), choices([], BACK)]);
    return paneScreen(ctx.runtime, `mall-store:${storeId}`, (pane) => {
      const clerk = speaker(FLAGSHIP_DESIGNER_STORES.includes(store) ? "boutique_bianca" : "shop_clerk", FLAGSHIP_DESIGNER_STORES.includes(store) ? "Bianca, at the counter" : "At the register", store.tagline);
      const [awning, trim] = colors(store);
      return el("div", { className: "resort", style: `--awning:${awning};--trim:${trim}` }, [
        el("div", { className: "store-head" }, [heading(store.name, null, pane(bagButton)), clerk]),
        chipLine(),
        pane(() => {
          const last = said().shop;
          if (last?.storeId === store.id) clerk.say(last.message, last.ok);
          return setMeter(store);
        }),
        pane(() => el("ul", { className: "goods-grid" }, store.items.map((item) => shelfItem(store, item)))),
        choices([], BACK),
      ]);
    });
  }

  /* ── The bag ────────────────────────────────────────────────────────── */

  function handle(result) {
    said().bag = result;
    sfx(result.ok ? "flip" : "error");
    persist();
    render();
  }

  function bagItem({ item, store }) {
    const info = itemDetails(item.id);
    const used = ensureAmenities(session()).used.includes(item.id);
    const inUse = isInUse(session(), item.id);
    const verb = info.slot === "use" ? "Use it" : inUse ? "Put away" : info.slot === "room" ? "Show in your room" : "Wear it";
    const act = info.slot === "use" ? useShopItem : toggleItem;
    return el("li", { className: `goods${inUse ? " is-owned" : ""}` }, [
      el("div", { className: "goods__art", innerHTML: productArt(info) }),
      el("div", { className: "goods__body" }, [
        el("h3", { textContent: item.name }), el("p", { textContent: store.name }),
        el("p", { className: "goods__tag", textContent: used ? "Used up. The shop has more." : `${info.perkText}${inUse ? "" : info.slot === "use" ? "" : " while in use"}` }),
      ]),
      used ? null : el("div", { className: "goods__buy" }, [
        el("button", { type: "button", className: `btn small${inUse ? "" : " primary"}`, textContent: verb, "data-label": `${item.name} use`, "aria-label": `${verb}: ${item.name}`, onclick: () => handle(act(session(), item.id)) }),
        el("button", { type: "button", className: "btn small ghost", textContent: `Sell, ${fmtChips(resaleValue(item.id))}`, "data-label": `${item.name} sell`, "aria-label": `Sell ${item.name} for ${fmtChips(resaleValue(item.id))}`, onclick: () => handle(sellShopItem(session(), item.id)) }),
      ]),
    ]);
  }

  function wardrobe() {
    const { worn, display } = ensureAmenities(session());
    const slot = (label, id) => el("li", { className: id ? "" : "is-empty" }, [
      el("span", { className: "slot__art", innerHTML: id ? productArt(itemDetails(id)) : "" }),
      el("span", { className: "slot__name", textContent: label }),
      el("span", { textContent: id ? `${itemDetails(id).name}. ${itemDetails(id).perkText}.` : "Empty" }),
    ]);
    return el("section", { className: "panel" }, [
      el("h2", { textContent: "On you" }), el("ul", { className: "slots" }, WEAR_SLOTS.map(([id, label]) => slot(label, worn[id]))),
      display.length ? el("p", { className: "dim", textContent: `On show in your room: ${display.map((id) => itemDetails(id).name).join(", ")}.` }) : null,
      moodLine(),
    ]);
  }

  function moodLine() {
    const moods = activeMoods(session());
    return moods.length ? el("p", { textContent: moods.map((mood) => `${mood.label}: ${mood.text}`).join(" ") }) : null;
  }

  function recentRounds() {
    const rounds = [
      ...ensureAmenities(session()).barOrders.map((drinkId) => ({ drinkId, venueId: null })),
      ...(session().bar?.orders ?? []).map(({ drinkId, venueId }) => ({ drinkId, venueId })),
    ].slice(-10).map(({ drinkId, venueId }) => {
      const bar = (venueId ? getBarVenueById(venueId) : null) ?? barForDrink(drinkId);
      const drink = bar?.drinks.find((d) => d.id === drinkId);
      return drink ? `${drink.name}, ${bar.name}` : null;
    }).filter(Boolean);
    if (!rounds.length) return null;
    return el("section", { className: "panel" }, [el("h2", { textContent: "Recent rounds" }), el("ul", { className: "plain-list" }, rounds.map((text) => el("li", { textContent: text })))]);
  }

  function renderMallBag() {
    return paneScreen(ctx.runtime, "mall-bag", (pane) => el("div", { className: "resort" }, [
      heading("Your bag", "Wear it, show it in your room, use it up or sell it back for half."), chipLine(),
      pane(() => outcomeNote(said().bag)),
      pane(() => {
        const items = listPurchasedItems(session());
        return items.length ? [wardrobe(), el("ul", { className: "goods-grid" }, items.map(bagItem))] : el("div", { className: "empty-note" }, [
          el("span", { innerHTML: productArt({ art: "tote", color: "#f1e2b8", trim: "#a06e23" }) }),
          el("p", { textContent: "Your bag is empty. The shops can help with that." }),
          el("button", { type: "button", className: "btn primary", textContent: "Go to the shops", onclick: () => pushView("mall-lobby") }),
        ]);
      }),
      pane(recentRounds),
      choices([], BACK),
    ]));
  }

  /* ── Bars ───────────────────────────────────────────────────────────── */

  function barDoor(bar, number) {
    const gate = canEnterBarVenue(session(), bar.id);
    const prices = bar.drinks.map((drink) => drink.price);
    const [glow, glass] = BAR_COLORS[bar.id] ?? BAR_COLORS.eyecandy;
    return el("li", {}, [el("button", { type: "button", className: "menu-btn bar-door", disabled: !gate.ok, style: `--glow:${glow}`, onclick: () => openOverlay(ctx.barOverlay, "bar", bar.id) }, [
      el("span", { className: "bar-door__art", innerHTML: barShelf(glow, glass) }),
      el("span", { className: "num", textContent: `${number}` }),
      el("span", { className: "bar-door__sign", textContent: bar.name }),
      el("span", { className: "bar-door__text", textContent: gate.ok ? plain(bar.location) : plain(gate.message ?? gate.reason) }),
      el("span", { className: "bar-door__price", textContent: `${bar.drinks.length} drinks, ${fmtChips(Math.min(...prices))} to ${fmtChips(Math.max(...prices))}` }),
      ensureBar(session()).venueVisits[bar.id] ? el("span", { className: "storefront__owned", textContent: "You have been here" }) : null,
    ])]);
  }

  function renderBarSelect() {
    return el("div", { className: "resort" }, [
      statusBanner(), heading("Bars", "Pick a stool. Each room pours its own list."), chipLine(),
      el("ul", { className: "store-row menu-list" }, BAR_VENUES.map((bar, i) => barDoor(bar, i + 1))),
      choices([], BACK),
    ]);
  }

  function renderBarMenu({ barId }) {
    const bar = getBarVenueById(barId);
    return el("div", { className: "resort" }, [
      statusBanner(), heading(bar?.name ?? "Bars", bar ? plain(bar.vibe) : ""), chipLine(),
      choices([{ label: "Take a stool", run: () => openOverlay(ctx.barOverlay, "bar", barId) }], BACK),
    ]);
  }

  /* ── Spa ────────────────────────────────────────────────────────────── */

  const HEAD_STATES = [[1, "Clear"], [8, "Warm"], [16, "Merry"], [30, "Swaying"], [Infinity, "Seeing two of everything"]];

  function spaStatus() {
    const level = getIntoxicationLevel(session());
    const { spa } = ensureAmenities(session());
    const fact = (label, value) => el("div", {}, [el("dt", { textContent: label }), el("dd", { textContent: value })]);
    const off = spaDiscount(session());
    return el("dl", { className: "facts" }, [
      fact("Your head", HEAD_STATES.find(([top]) => level < top)[1]),
      ...Object.values(MOODS).filter((mood) => hasMood(session(), mood.id)).map((mood) => fact(mood.label, "Until dawn")),
      off ? fact("Your price", `${off}% off`) : null,
      el("div", {}, [el("dt", { textContent: "Stamp card" }), el("dd", { className: "stamps", "aria-label": `${spa.stamps} of ${SPA_CARD_SIZE - 1} stamps` }, [
        ...Array.from({ length: SPA_CARD_SIZE - 1 }, (_, i) => el("i", { className: i < spa.stamps ? "is-on" : "" })), "then one free",
      ])]),
    ]);
  }

  function effectText(treatment) {
    return [
      treatment.sober ? (treatment.sober >= 100 ? "Sobers you up completely" : `Clears your head by ${treatment.sober} points`) : null,
      treatment.mood ? `${MOODS[treatment.mood].label} until dawn. ${MOODS[treatment.mood].text}` : null,
    ].filter(Boolean).join(". ");
  }

  function treatmentCard(treatment) {
    const quote = spaQuote(session(), treatment.id);
    const tried = ensureAmenities(session()).spa.tried.includes(treatment.id);
    return el("li", {}, [el("button", { type: "button", className: "treatment", onclick: () => takeTreatment(treatment) }, [
      el("span", { className: "treatment__art", innerHTML: spaScene(treatment.scene) }),
      el("span", { className: "treatment__name", "data-label": treatment.name, textContent: treatment.name }),
      el("span", { className: "treatment__time", textContent: `${treatment.minutes} minutes${tried ? ". You have had this" : ""}` }),
      el("span", { className: "treatment__text", textContent: treatment.text }),
      el("span", { className: "goods__tag", textContent: `${effectText(treatment)}`.replace(/\.$/, "") }),
      priceTag(quote.price, treatment.price),
    ])]);
  }

  function takeTreatment(treatment) {
    const result = treatment === QUIET_TEA ? pourTea(session()) : bookTreatment(session(), treatment.id);
    said().spa = result;
    sfx(result.ok ? "unlock" : "error");
    persist();
    render();
    if (result.ok) ctx.runtime.live?.["spa-menu"]?.querySelector(".spa-stage")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function spaStage() {
    const { spa } = ensureAmenities(session());
    const result = said().spa;
    const last = result?.ok ? spa.last : null;
    const treatment = [...SPA_TREATMENTS, QUIET_TEA].find((t) => t.id === last?.id);
    return el("div", { className: "scene spa-stage" }, [
      el("div", { className: "scene__art", innerHTML: spaScene(treatment?.scene) }),
      el("div", { className: "spa-stage__words", role: "status" }, last
        ? [el("strong", { textContent: last.title }), el("p", { textContent: last.text }), last.effects ? el("p", { textContent: last.effects }) : null]
        : [el("strong", { textContent: result ? "Not today" : "Breathe out" }), el("p", { textContent: result?.message ?? "Phones on silent, robes on the hook. Nobody here knows what the point spread is." })]),
    ]);
  }

  function renderSpaMenu() {
    return paneScreen(ctx.runtime, "spa-menu", (pane) => el("div", { className: "resort resort--spa" }, [
      heading("The Spa", "Take the edge off, sleep well or simply glow."), chipLine(),
      pane(spaStage), pane(spaStatus),
      pane(() => {
        const free = spaQuote(session(), SPA_TREATMENTS[0].id).free;
        return free ? el("p", { className: "outcome", textContent: free === "voucher" ? "The concierge has your next treatment covered. Pick any one." : "Your stamp card is full. The next treatment is on the house." }) : null;
      }),
      pane(() => el("ul", { className: "treatments" }, SPA_TREATMENTS.map(treatmentCard))),
      pane(() => choices([{ label: "Quiet tea", note: teaPoured(session()) ? "One cup a day. The kettle is back on at dawn" : QUIET_TEA.text, disabled: teaPoured(session()), run: () => takeTreatment(QUIET_TEA) }], BACK)),
    ]));
  }

  return {
    "casino-floor": renderCasinoFloor,
    "mall-lobby": renderMallLobby,
    "mall-zone": renderMallZone,
    "mall-store": renderMallStore,
    "mall-bag": renderMallBag,
    "bar-select": renderBarSelect,
    "bar-menu": renderBarMenu,
    "spa-menu": renderSpaMenu,
  };
}
