#!/usr/bin/env node
/**
 * Smoke tests for Strip limo / rideshare destination travel (web terminal).
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const js = (...parts) => join(root, "docs", "js", ...parts);

let failed = 0;
function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failed += 1;
  } else {
    console.log(`ok  — ${msg}`);
  }
}

const { PlayerSession } = await import(js("core.js"));
const { makePhoneCall, PHONE_CALLS } = await import(js("room-amenities.js"));
const { ensureHotel } = await import(js("hotel.js"));
const { RewardsTracker } = await import(js("rewards.js"));
const { MACHINES } = await import(js("slots.js"));
const { SLOT_CATEGORIES } = await import(js("slots-ui.js"));
const { cabinetOf } = await import(js("ui/slot-cabinets.js"));
const { ALONG, rideArt, showArt } = await import(js("ui/strip-art.js"));
const { SIGHTS } = await import(js("ui/city-scene.js"));
const { PLACES } = await import(js("gfx/vegas/data.js"));
const { CALL_TREES } = await import(js("phone-call-trees.js"));
const {
  startRideshareCall,
  listUnlockedContacts,
  getContactDef,
} = await import(js("phone-contacts.js"));
const {
  STRIP_DESTINATIONS,
  ensureStripTravel,
  unlockLimoService,
  unlockRideshareService,
  travelByLimo,
  filterMachinesForDestination,
  getCurrentDestination,
  getActivityBranding,
  isAwayFromHome,
  isLimoUnlocked,
  HOME_DESTINATION_ID,
} = await import(js("strip-destinations.js"));

const css = readFileSync(join(root, "docs", "css", "strip-destinations.css"), "utf8");
const stills = (id) => [0, 1, 2, 3].map((hour) => readFileSync(join(root, `docs/assets/venues/sets/stop-${id}-${hour}.webp`)));
for (const [id, name] of Object.entries({ luxor: "Luxor", excalibur: "Excalibur", bellagio: "Bellagio", circa: "Circa" })) {
  check(new RegExp(`html\\.dest-${id} \\.banner h1 \\{[^}]*var\\(--`).test(css), `${name} letters its titles in its own tokens`);
  check(css.includes(`.strip-dest-card--${id} { --tint:`), `${name} has a card in its own colour`);
  check(stills(id).every((file) => file.length > 12_000 && file.length < 80_000) && SIGHTS[`stop-${id}`] && SIGHTS[`out-${id}`], `${name} has its picture at each hour, and a view with your back to it`);
  const machines = STRIP_DESTINATIONS[id].exclusiveSlotIds.map((machine) => cabinetOf({ id: machine }));
  check(machines.every(Boolean) && new Set(machines.map((cabinet) => JSON.stringify(cabinet))).size === 5, `${name}'s five slots each have their own cabinet`);
}
check(new Set(Object.keys(STRIP_DESTINATIONS).flatMap((id) => stills(id).map((file) => file.toString("base64")))).size === 20, "no two properties, and no two hours, share a picture");

// The car passes what stands there, in its real order: north up the Boulevard, and back down it.
const passed = (art) => [...art.matchAll(/stop-(\w+)-\d\.webp" x="(\d+)"/g)].sort((a, b) => a[2] - b[2]).map(([, id]) => id);
const north = ALONG.map((id) => PLACES[`dest_${id}`].y);
check(ALONG.length === Object.keys(STRIP_DESTINATIONS).length && north.every((y, i) => !i || y > north[i - 1]), "the stops are named from south to north");
check(passed(rideArt("limo", "mandalay_bay", "circa", 1)).join() === "mandalay_bay,luxor,excalibur,bellagio,circa", "the Strip goes by in order on the way north");
check(passed(rideArt("limo", "bellagio", "luxor", 2)).join() === "bellagio,excalibur,luxor", "and the other way round on the way south, no further than the car goes");
check([0, 1, 2, 3].every((hour) => rideArt("limo", "luxor", "excalibur", hour).includes(`stop-luxor-${hour}.webp`)), "it looks as it does at that hour");
for (const ride of [["mandalay_bay", "circa", 3], ["bellagio", "mandalay_bay", 1], ["luxor", "excalibur", 0]]) {
  const art = rideArt("limo", ...ride);
  check(!/NaN|undefined/.test(art) && art.length < 120_000 && art.includes("--far:-"), `the ride from ${ride[0]} to ${ride[1]} is drawn`);
}
for (const pick of STRIP_DESTINATIONS.excalibur.signature.picks) check(showArt("joust", pick).includes(`${pick} wins`), `the joust shows ${pick} winning`);
for (const pick of STRIP_DESTINATIONS.circa.signature.picks) check(showArt("board", pick).includes(`>${pick}<`), `the wall shows a ${pick.toLowerCase()}`);
for (const [, body] of css.matchAll(/html\.dest-[a-z]+(?:\s+[^{]+)?\{([^}]*)\}/g)) check(!/(^|[\s;])--[a-z]/.test(body), "a property's palette lives in one place, the tokens in strip-destinations.js");
check(css.includes("strip-dest-list"), "destination list CSS present");

check(Boolean(PHONE_CALLS.limo_service), "limo_service phone call catalogued");
check(Boolean(CALL_TREES.rideshare_driver?.voice?.hello), "rideshare call tree present");

{
  // Regression: strip-limo-ui must not pull menuBtn from ctx (web terminal never provides it).
  const source = readFileSync(js("strip-limo-ui.js"), "utf8");
  check(
    source.includes("function menuBtn(") && !/const\s*\{[^}]*menuBtn[^}]*\}\s*=\s*ctx/.test(source),
    "strip-limo-ui defines local menuBtn (not destructured from ctx)",
  );
  const appJs = readFileSync(js("app.js"), "utf8");
  check(appJs.includes("...stripLimoRenderers"), "app.js mounts stripLimoRenderers into RENDERERS");

  // Minimal DOM so createShell/el can build the dispatch view in Node.
  if (typeof globalThis.document === "undefined") {
    globalThis.document = {
      documentElement: { style: { setProperty() {}, removeProperty() {} }, dataset: {}, classList: { remove() {}, add() {}, [Symbol.iterator]: function* () {} } },
      body: { classList: { toggle() {} } },
      createElement: (tag) => {
        const kids = [];
        const attrs = {};
        return {
          tagName: String(tag).toUpperCase(),
          className: "",
          children: kids,
          style: {},
          dataset: {},
          setAttribute(k, v) { attrs[k] = v; },
          appendChild(c) { kids.push(c); return c; },
          replaceChildren(...nodes) { kids.length = 0; kids.push(...nodes); },
          addEventListener() {},
          textContent: "",
          innerHTML: "",
          get disabled() { return Boolean(attrs.disabled); },
          set disabled(v) { attrs.disabled = v; },
        };
      },
      createTextNode: (t) => ({ textContent: String(t) }),
    };
    globalThis.window = {
      addEventListener() {},
      matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
    };
  }

  const { buildStripLimoRenderers } = await import(js("strip-limo-ui.js"));
  const { createShell, createViewStack } = await import(js("ui/shell.js"));
  const session = new PlayerSession({ playerName: "Limo UI", chips: 5000 });
  session.rpg = { flags: {} };
  ensureHotel(session).reachedRoom = true;
  unlockLimoService(session);
  const views = createViewStack({ persist: () => {}, render: () => {} });
  const ctx = {
    get session() { return session; },
    persist: () => {},
    render: () => {},
    pushView: views.pushView,
    navigateTo: views.navigateTo,
    goBack: views.goBack,
    viewStack: views.stack,
  };
  Object.assign(ctx, createShell(ctx));
  // Intentionally omit menuBtn from ctx — web terminal does the same.
  check(typeof ctx.menuBtn !== "function", "web-terminal-like ctx has no menuBtn");
  const renderers = buildStripLimoRenderers(ctx);
  check(typeof renderers["strip-limo"] === "function", "strip-limo renderer registered");
  let rendered = null;
  try {
    rendered = renderers["strip-limo"]();
  } catch (err) {
    console.error(err);
  }
  check(Boolean(rendered), "strip-limo renders without throwing when menuBtn missing from ctx");
}

{
  const session = new PlayerSession({ playerName: "Limo Tester", chips: 5000 });
  session.rpg = { flags: {} };
  ensureHotel(session).reachedRoom = true;
  ensureStripTravel(session);
  check(!isLimoUnlocked(session), "limo locked before call");
  const call = makePhoneCall(session, "limo_service");
  check(call.ok && call.openLimoDispatch, "limo call opens dispatch");
  check(isLimoUnlocked(session), "limo unlocked after call");
}

{
  const session = new PlayerSession({ playerName: "Rideshare Tester", chips: 5000 });
  session.rpg = { flags: {} };
  new RewardsTracker(session).ensureRewards();
  ensureStripTravel(session);
  check(!isLimoUnlocked(session), "dispatch locked before rideshare");
  const contact = getContactDef(session, "rideshare_driver");
  check(Boolean(contact), "rideshare_driver contact exists");
  const unlocked = listUnlockedContacts(session).some((c) => c.id === "rideshare_driver");
  check(unlocked, "rideshare contact always unlockable");
  const dial = startRideshareCall(session);
  check(dial.ok && dial.contactId === "rideshare_driver", "startRideshareCall ok");
  check(isLimoUnlocked(session), "dispatch unlocked via rideshare dial");
  check(session.stripTravel.rideshareUnlocked, "rideshareUnlocked flag set");
  check(!session.stripTravel.limoUnlocked, "limoUnlocked stays false on rideshare-only path");
  const trip = travelByLimo(session, "circa", { mode: "rideshare" });
  check(trip.ok && trip.mode === "rideshare", "rideshare travel to Circa");
  check(session.stripTravel.lastRideMode === "rideshare", "lastRideMode rideshare");
}

{
  const session = new PlayerSession({ playerName: "Traveler", chips: 5000 });
  session.rpg = { flags: {} };
  ensureHotel(session).reachedRoom = true;
  unlockLimoService(session);
  const before = session.wallet.balance;
  const trip = travelByLimo(session, "luxor");
  check(trip.ok, "travel to Luxor ok");
  check(session.wallet.balance === before - STRIP_DESTINATIONS.luxor.fare, "Luxor fare debited");
  check(getCurrentDestination(session).id === "luxor", "current dest Luxor");
  check(isAwayFromHome(session), "away from home");
  const luxorSlots = filterMachinesForDestination(session, MACHINES).filter((m) => m.destinationId === "luxor");
  check(luxorSlots.length === 5, "five Luxor exclusive slots visible");
  const homeOnlyHidden = filterMachinesForDestination(session, MACHINES).some((m) => m.destinationId === "bellagio");
  check(!homeOnlyHidden, "Bellagio exclusives hidden at Luxor");
  const fortuneVisible = filterMachinesForDestination(session, MACHINES).some((m) => m.id === "fortune");
  check(!fortuneVisible, "homeOnly fortune hidden away from Mandalay");
  const brand = getActivityBranding(session, "blackjack", "Blackjack");
  check(brand.name === "Sphinx Blackjack", "Luxor blackjack branding");
  const home = travelByLimo(session, HOME_DESTINATION_ID);
  check(home.ok && home.fare === 0, "return home complimentary");
  check(!isAwayFromHome(session), "back home");
  const fortuneHome = filterMachinesForDestination(session, MACHINES).some((m) => m.id === "fortune");
  check(fortuneHome, "homeOnly fortune visible at Mandalay");
}

{
  const session = new PlayerSession({ chips: 50 });
  unlockLimoService(session);
  const poor = travelByLimo(session, "bellagio");
  check(!poor.ok, "insufficient chips blocks Bellagio");
}

{
  const awayIds = ["luxor", "excalibur", "bellagio", "circa"];
  const progressives = {
    luxor: "luxor_ra",
    excalibur: "excalibur_grail",
    bellagio: "bellagio_fontana",
    circa: "circa_downtown",
  };
  for (const destId of awayIds) {
    const dest = STRIP_DESTINATIONS[destId];
    check(dest.exclusiveSlotIds.length === 5, `${destId} has 5 exclusives`);
    check(Boolean(dest.activityBranding?.slots?.name), `${destId} slots activity branding`);
    for (const id of dest.exclusiveSlotIds) {
      const m = MACHINES.find((x) => x.id === id);
      check(Boolean(m), `machine ${id} exists`);
      check(m.destinationOnly === true, `${id} destinationOnly`);
      check(m.destinationId === destId, `${id} destinationId ${destId}`);
      check(cabinetOf(m)?.family === "Strip Exclusive", `${id} Strip Exclusive category`);
    }
    const progressive = MACHINES.find(
      (m) => m.destinationId === destId && m.progressive && m.progressivePoolId === progressives[destId],
    );
    check(Boolean(progressive), `${destId} progressive pool ${progressives[destId]}`);
  }
  check(SLOT_CATEGORIES.some((c) => c.id === "Strip Exclusive"), "Strip Exclusive category registered");
  check(Object.keys(STRIP_DESTINATIONS).length === 5, "5 destinations incl home");
  const fortune = MACHINES.find((m) => m.id === "fortune");
  check(fortune?.homeOnly === true, "fortune marked homeOnly");
}

{
  const session = new PlayerSession({ chips: 5000 });
  unlockRideshareService(session);
  check(isLimoUnlocked(session), "unlockRideshareService enables dispatch");
}

{
  // Regression: strip-limo-ui must not pull menuBtn from ctx (web terminal never provides it).
  const source = readFileSync(js("strip-limo-ui.js"), "utf8");
  check(
    source.includes("function menuBtn(") && !/const\s*\{[^}]*menuBtn[^}]*\}\s*=\s*ctx/.test(source),
    "strip-limo-ui defines local menuBtn (not destructured from ctx)",
  );
  const appJs = readFileSync(js("app.js"), "utf8");
  check(appJs.includes("...stripLimoRenderers"), "app.js mounts stripLimoRenderers into RENDERERS");

  // Minimal DOM so createShell/el can build the dispatch view in Node.
  if (typeof globalThis.document === "undefined") {
    globalThis.document = {
      documentElement: { style: { setProperty() {}, removeProperty() {} }, dataset: {}, classList: { remove() {}, add() {}, [Symbol.iterator]: function* () {} } },
      body: { classList: { toggle() {} } },
      createElement: (tag) => {
        const kids = [];
        const attrs = {};
        return {
          tagName: String(tag).toUpperCase(),
          className: "",
          children: kids,
          style: {},
          dataset: {},
          setAttribute(k, v) { attrs[k] = v; },
          appendChild(c) { kids.push(c); return c; },
          replaceChildren(...nodes) { kids.length = 0; kids.push(...nodes); },
          addEventListener() {},
          textContent: "",
          innerHTML: "",
          get disabled() { return Boolean(attrs.disabled); },
          set disabled(v) { attrs.disabled = v; },
        };
      },
      createTextNode: (t) => ({ textContent: String(t) }),
    };
    globalThis.window = {
      addEventListener() {},
      matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
    };
  }

  const { buildStripLimoRenderers } = await import(js("strip-limo-ui.js"));
  const { createShell, createViewStack } = await import(js("ui/shell.js"));
  const session = new PlayerSession({ playerName: "Limo UI", chips: 5000 });
  session.rpg = { flags: {} };
  ensureHotel(session).reachedRoom = true;
  unlockLimoService(session);
  const views = createViewStack({ persist: () => {}, render: () => {} });
  const ctx = {
    get session() { return session; },
    persist: () => {},
    render: () => {},
    pushView: views.pushView,
    navigateTo: views.navigateTo,
    goBack: views.goBack,
    viewStack: views.stack,
  };
  Object.assign(ctx, createShell(ctx));
  check(typeof ctx.menuBtn !== "function", "web-terminal-like ctx has no menuBtn");
  const renderers = buildStripLimoRenderers(ctx);
  check(typeof renderers["strip-limo"] === "function", "strip-limo renderer registered");
  let rendered = null;
  try {
    rendered = renderers["strip-limo"]();
  } catch (err) {
    console.error(err);
  }
  check(Boolean(rendered), "strip-limo renders without throwing when menuBtn missing from ctx");
}

{
  const surface = "--plum-800";
  const themed = ["--night", surface, "--brass", "--brass-300", "--brass-fill", "--felt", "--panel", "--line", "--cream",
    "--cyan", "--cyan-dim", "--magenta", "--bg-panel", "--bg-input", "--border"];
  const channel = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const luminance = (hex) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const away = ["luxor", "excalibur", "bellagio", "circa"];
  for (const destId of away) {
    const { tokens, signature } = STRIP_DESTINATIONS[destId];
    for (const key of themed) check(Boolean(tokens[key]), `${destId} token ${key}`);
    for (const ink of ["--cream", "--brass-100", "--brass-300", "--cyan", "--rose"]) {
      check(contrast(tokens[ink], tokens[surface]) >= 4.5, `${destId} ${ink} reads on its panels (${contrast(tokens[ink], tokens[surface]).toFixed(1)}:1)`);
    }
    check(contrast("#2a1507", tokens["--brass"]) >= 4.5, `${destId} primary buttons read`);
    check(Boolean(signature?.name && signature.text), `${destId} has a show of its own`);
  }
  check(Object.keys(STRIP_DESTINATIONS.mandalay_bay.tokens).length === 0, "home uses the design system's own colours");
  check(new Set(away.map((id) => STRIP_DESTINATIONS[id].tokens["--cyan"])).size === 4, "every accent is different");
  check(STRIP_DESTINATIONS.luxor.tokens["--cyan"] === "#e6b422", "Luxor menu accent is desert gold");
  check(STRIP_DESTINATIONS.circa.tokens["--cyan"] === "#00e5ff", "Circa menu accent is neon cyan");

  check(!/Cormorant|text-transform:\s*uppercase|letter-spacing/.test(css), "every property keeps to the house typefaces");
  check(!/table-theme-|slot-theme-|\.machine-/.test(css), "no styles left for the retired machine frame");

  const casinoCss = readFileSync(join(root, "docs", "css", "casino.css"), "utf8");
  check(/\.btn\.primary[^}]*background: var\(--brass-fill\)/.test(casinoCss) && /\.panel \{[^}]*background: var\(--panel\)/.test(casinoCss), "casino.css buttons and panels take the destination's tokens");
  check(!casinoCss.includes("rgba(57, 197, 207"), "casino.css has no hardcoded Mandalay cyan RGBA");

  const session = new PlayerSession({ chips: 5000 });
  unlockLimoService(session);
  travelByLimo(session, "luxor");
  check(getActivityBranding(session, "sportsbook").name === "Desert Book", "Luxor sportsbook branding");
  check(getActivityBranding(session, "slots").name === "Pyramid Slots", "Luxor slots branding");
  travelByLimo(session, "circa");
  check(getActivityBranding(session, "sportsbook").name === "Stadium Sportsbook", "Circa sportsbook branding");
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nAll strip-limo smoke checks passed.");
