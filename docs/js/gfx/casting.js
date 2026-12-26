/**
 * Who plays whom: a look (see people.js) is matched with one of the people there are (docs/assets/people/cast.json), and the clothes are dyed in its colours.
 * Sums only, so that Node checks can use it.
 *
 *   castLook(look, book, { seed, worn })     { id, dyes: [coat, second garment, hair, skin: [r, g, b] as light | null] }     worn: Map of id -> how many stand here already
 */

// ─── What a look asks for ──────────────────────────────────────────────────

const DRESSES = new Set(["gown", "cocktail", "sundress", "bride", "bridesmaid", "showgirl"]);
const HER_HAIR = new Set(["bun", "long", "ponytail", "wavy", "bob", "updo", "braid", "pixie"]);
export const isFemme = (look) => look.femme ?? (!look.beard && (DRESSES.has(look.outfit) || HER_HAIR.has(look.hairstyle)));

/** What people may wear for an outfit, the best first (tags of cast.json). */
const WEAR = {
  tux: ["tux", "evening", "business"], suit: ["suit", "business", "evening"], business: ["business", "suit"], bachelor: ["tux", "evening", "suit", "business"], concierge: ["staff:concierge", "suit", "business"],
  dealer: ["staff:dealer", "staff:server", "business"], server: ["staff:server", "staff:dealer", "business"], valet: ["staff:valet", "staff:concierge", "staff:dealer", "business"], security: ["staff:security", "suit", "business"],
  chef: ["staff:chef", "staff:server", "casual"], housekeeper: ["staff:housekeeper", "staff:chef", "casual"], lifeguard: ["staff:lifeguard", "sporty", "pool", "casual"],
  gown: ["gown", "evening", "cocktail"], bride: ["bride", "gown", "evening"], bridesmaid: ["bridesmaid", "gown", "cocktail", "evening"], cocktail: ["cocktail", "evening", "gown"], sundress: ["sundress", "resort", "casual"], showgirl: ["showgirl", "gown", "cocktail", "evening"],
  polo: ["polo", "casual"], tee: ["tee", "casual"], hoodie: ["hoodie", "casual"], jersey: ["jersey", "sporty", "casual"], aloha: ["aloha", "resort", "pool", "casual"], tourist: ["tourist", "resort", "casual"], cowboy: ["cowboy", "casual"], biker: ["biker", "casual"],
  jumpsuit: ["jumpsuit", "staff:valet", "evening"], robe: ["robe", "resort", "aloha", "casual"], swim: ["pool", "resort", "sporty", "casual"], boxer: ["boxer", "sporty", "casual"], knight: ["knight", "staff:valet", "suit"],
};
/** Clothes nobody wears who was not asked to: a guest is no croupier. */
const own = (tag) => tag.startsWith("staff:") || ["showgirl", "bride", "knight", "jumpsuit", "robe", "child", "boxer", "cowboy", "biker"].includes(tag);

const STYLES = {
  buzz: ["buzz", "short", "balding"], bald: ["bald", "balding", "buzz"], balding: ["balding", "bald"], short: ["short", "side", "buzz"], side: ["side", "short"], swept: ["side", "short"], pomp: ["side", "short"], curly: ["curly", "afro"], afro: ["afro", "curly"], locs: ["locs", "afro", "curly"],
  long: ["long", "ponytail"], wavy: ["long", "bob", "curly"], bob: ["bob", "pixie", "short"], pixie: ["pixie", "short", "bob"], bun: ["bun", "updo", "ponytail"], updo: ["updo", "bun"], ponytail: ["ponytail", "bun"], braid: ["braid", "ponytail", "long"],
};

const light = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Red, green and blue as light, of 0xrrggbb or "#rrggbb". */
export const lightOf = (hex) => { const n = typeof hex === "string" ? parseInt(hex.slice(1), 16) : hex; return [16, 8, 0].map((s) => light(((n >> s) & 255) / 255)); };
const bright = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** How far apart two colours look, 0 to about 1.5. */
function apart(a, b) { const [p, q] = [a, b].map((c) => lightOf(c).map(Math.cbrt)); return Math.hypot((p[0] - q[0]) * 0.8, p[1] - q[1], (p[2] - q[2]) * 0.6) * 1.4; }
/** Whether cloth of this colour could be taken for the skin of its wearer: much like it, or a brown not far from it. */
const bare = (cloth, skin) => { const d = apart(cloth, skin); const [r, g, b] = lightOf(cloth); return d < 0.2 || (d < 0.45 && r > g && g > b && r - b > r * 0.3); };

// ─── The choice ────────────────────────────────────────────────────────────

/** The part of the score that only depends on the look and the person: lower is better, Infinity: never. */
function misfit(look, who, femme) {
  // Who has a name is met once.
  if (who.named) return Infinity; const tags = who.tags ?? []; const child = who.sex === "c" || tags.includes("child"); if (child !== Boolean(look.child)) return Infinity;
  if (!child && who.sex !== (femme ? "f" : "m")) return Infinity;
  const wants = WEAR[look.outfit] ?? WEAR.suit; const rank = wants.findIndex((tag) => tags.includes(tag)); let miss = child ? 0 : rank < 0 ? 5 : rank * 1.1;
  // The uniform makes the job: any skin and any hair may be in it.
  if (!child && rank !== 0 && own(wants[0])) miss += 3.5;
  if (!child && rank !== 0 && tags.some((tag) => own(tag) && !wants.includes(tag))) miss += 6;
  if (who.skin && look.skin !== undefined) miss += apart(look.skin, who.skin) * 3.2;
  if (who.hair && !look.dyed && look.hair !== undefined && !look.hat) miss += Math.min(...[who.hair.default, ...(who.hair.also ?? [])].map((c) => apart(look.hair, c)));
  if (who.style && look.hairstyle) { const at = (STYLES[look.hairstyle] ?? [look.hairstyle]).indexOf(who.style); miss += at < 0 ? 1 : at * 0.35; }
  if (who.old !== undefined) miss += Boolean(look.old) === Boolean(who.old) ? 0 : look.old ? 1.6 : 1.1;
  if (who.beard !== undefined && !femme) miss += Boolean(look.beard) === Boolean(who.beard) ? 0 : 0.5;
  if (Boolean(look.hat) !== Boolean(who.hat)) miss += 0.8; if (Boolean(look.glasses) !== Boolean(who.glasses)) miss += 0.5;
  return miss;
}

const mix = (n) => { let h = n | 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hashed = (text) => { let h = 7; for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h; };

/** What it costs to meet the same person again: more than another head of hair, less than the wrong uniform. */
const again = (n) => (n ? 2.4 + Math.min(3, n - 1) * 0.5 : 0);

/** @param {object} look @param {{ people: Record<string, object> }} book @param {{ seed?: number, worn?: Map<string, number>, without?: Set<string>, only?: { has(id: string): boolean } }} [options] `without`: files that could not be had; `only`: those to choose from; `tones`: colours worn here already, and by how many */
export function castLook(look, book, { seed = 1, worn = null, without = null, only = null, tones = null } = {}) {
  const femme = isFemme(look); let id = null; let least = Infinity;
  if (look.who && book.people[look.who] && !without?.has(look.who) && (!only || only.has(look.who))) id = look.who;
  else for (const [name, who] of Object.entries(book.people)) {
    if (without?.has(name) || (only && !only.has(name))) continue;
    // Chance decides between those who fit about equally well, and whoever stands here already steps back for somebody new.
    const score = misfit(look, who, femme) + mix(seed ^ hashed(name)) * 1.5 + again(worn?.get(name) ?? 0);
    if (score < least) { least = score; id = name; }
  }
  if (!id && look.child) return castLook({ ...look, child: false }, book, { seed, worn, without, only, tones });
  return { id, dyes: id ? dyesOf(look, book.people[id], seed, tones) : [] };
}

const OF_ACCENT = /tie|scarf|trim|sash|bow|lapel|cuff|stripe/; const BELOW = /trousers|skirt|shorts|jeans|bottom/;
/** Real cloth is never as loud as a colour on a screen. */
export const calm = (c) => { const level = bright(c); const most = Math.max(...c); const loud = most > 0 ? ((most - Math.min(...c)) / most) * Math.min(1, most * 2.2) : 0; const share = 0.08 + 0.3 * loud; return c.map((k) => (k * (1 - share) + level * share) * (1 - 0.12 * loud)); };

/**
 * Colours for what of a person takes a dye: the first garment, the second, the hair. The people's own colours are the choice of whoever made them (`default`, `also`);
 * a look says otherwise only where it means to (`dyed`, or `dyes: { coat: 0x... }`). Whoever has a name stays as drawn; the player (`tinted`) chooses coat, hair and skin.
 */
export function dyesOf(look, who, seed = 1, tones = null) {
  if (who.named && !look.tinted) return [null, null, null, null]; const out = [null, null, null, look.tinted ? lightOf(look.skin) : null]; const { tint = [], tags = [] } = who; const pair = tags.includes("suit") || tags.includes("tux"); let top = null;
  // Chance chooses, but a colour that many here wear already is less likely.
  const seen = (c) => { let n = 0; for (const [tone, many] of tones ?? []) if (apart(tone, c) < 0.14) n += many; return n; };
  // Cloth as brown as its wearer would look like none: another of the colours is taken.
  const own = ({ default: was, also = [] }, salt) => [was, ...also].map((c, i) => [mix(seed ^ (salt + i * 7919)) - Math.min(4, seen(c)) * 0.6 - (who.skin && bare(c, who.skin) ? 4 : 0), c]).sort((a, b) => b[0] - a[0])[0][1];
  tint.forEach((t, i) => {
    let wish = look.dyes?.[t.name] ?? null; let asked = true; if (wish === null && look.dyed) wish = OF_ACCENT.test(t.name) ? look.accent : BELOW.test(t.name) && !(pair && top !== null) ? null : look.color;
    // A suit is of one cloth, or it is two halves that go together.
    if (wish === null || wish === undefined) { wish = pair && i > 0 && top !== null ? top : own(t, 0x51f3 + i * 977); asked = typeof wish === "number"; } if (i === 0) out.tone = top = wish;
    out[t.channel ?? i] = asked ? calm(lightOf(wish)) : lightOf(wish);
  });
  if (who.hair) {
    const { default: was, also = [] } = who.hair; let wish = look.dyed ? look.hair : null;
    if (wish === null || wish === undefined) { wish = [was, ...also].reduce((best, c) => (look.hair !== undefined && apart(look.hair, c) + mix(seed ^ hashed(c)) * 0.12 < apart(look.hair, best) ? c : best), was); }
    out[2] = lightOf(wish);
  }
  return out;
}
