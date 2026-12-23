/** The hold'em table itself, seen from the player's chair, and where everything on it goes. */

/** Hand-picked faces for the regulars in holdem/bots.js. */
const REGULARS = {
  Nadia: { skin: 0xc98d62, hair: 0x1c1518, hairstyle: "bun", outfit: "suit", color: 0x2f6f86, accent: 0x2fb6b4, glasses: "clear" },
  Walt: { skin: 0xf2cfae, hair: 0xb9b4b8, hairstyle: "side", outfit: "polo", color: 0x5d8a52, accent: 0xe2ac4a, glasses: "clear", beard: true },
  Priya: { skin: 0xa56c46, hair: 0x1c1518, hairstyle: "long", outfit: "cocktail", color: 0xb5404e, accent: 0xe2ac4a },
  "Big Lou": { skin: 0xe0ac84, hair: 0x5a3520, hairstyle: "bald", outfit: "aloha", color: 0xd58a3a, accent: 0xff7a3c, beard: true, build: 1.14 },
  Dex: { skin: 0x7a4a30, hair: 0x5a3520, hairstyle: "afro", outfit: "hoodie", color: 0xd58a3a, accent: 0xf25c8a, glasses: "clear" },
  Marguerite: { skin: 0xf0c6a0, hair: 0xb9b4b8, hairstyle: "curly", outfit: "gown", color: 0x3b4f86, accent: 0xe2ac4a },
  Tomas: { skin: 0xc98d62, hair: 0x2e1d16, hairstyle: "swept", outfit: "polo", color: 0xb5404e, accent: 0x2fb6b4 },
  Imani: { skin: 0x8d5a3a, hair: 0x1c1518, hairstyle: "curly", outfit: "suit", color: 0x2f8a7a, accent: 0xe2ac4a },
  Cody: { skin: 0xf2cfae, hair: 0x8a5a30, hairstyle: "short", outfit: "biker", color: 0x2c2c38, accent: 0xff7a3c, hat: "cap" },
  Mei: { skin: 0xf0c6a0, hair: 0x1c1518, hairstyle: "ponytail", outfit: "hoodie", color: 0xc9607e, accent: 0x2fb6b4 },
};
export const lookOf = (name) => ({ height: 1, build: 1, glasses: false, beard: false, hat: null, ...REGULARS[name] });

/** Fractions of the scene: where each seat, its bet and its dealer button sit. Clockwise from the player's left. */
const WIDE = {
  you: { seat: [0.5, 0.855], bet: [0.5, 0.65], button: [0.372, 0.735] },
  a: { seat: [0.098, 0.6], bet: [0.265, 0.575], button: [0.222, 0.44] },
  b: { seat: [0.235, 0.2], bet: [0.335, 0.375], button: [0.375, 0.225] },
  c: { seat: [0.765, 0.2], bet: [0.665, 0.375], button: [0.625, 0.225] },
  d: { seat: [0.902, 0.6], bet: [0.735, 0.575], button: [0.778, 0.44] },
  dealer: [0.5, 0.075], pot: [0.5, 0.28], board: [0.5, 0.465],
};
const TALL = {
  you: { seat: [0.5, 0.86], bet: [0.5, 0.665], button: [0.645, 0.725] },
  a: { seat: [0.13, 0.62], bet: [0.4, 0.592], button: [0.27, 0.725] },
  b: { seat: [0.15, 0.2], bet: [0.27, 0.345], button: [0.33, 0.27] },
  c: { seat: [0.85, 0.2], bet: [0.73, 0.345], button: [0.67, 0.27] },
  d: { seat: [0.87, 0.62], bet: [0.6, 0.592], button: [0.73, 0.725] },
  dealer: [0.5, 0.07], pot: [0.5, 0.245], board: [0.5, 0.455],
};

/** Which places the others take, clockwise, for one to four of them. */
const PLACES = { 1: ["b"], 2: ["b", "c"], 3: ["a", "b", "c"], 4: ["a", "b", "c", "d"] };

const isSmall = (w) => w < 640;
/** An upright phone gets the tall table; one on its side keeps the wide one, drawn small. */
export const isTall = (w, h) => isSmall(w) && h > w * 0.75;
export const layoutFor = (w, h) => (isTall(w, h) ? TALL : WIDE);
export const placesFor = (others) => ["you", ...PLACES[others]];

/** An oval a little wider at the near side than the far one. */
function oval(w, h, inset, drop = 0) {
  const tall = isTall(w, h);
  const cx = w / 2;
  const cy = h * (tall ? 0.475 : 0.49);
  const rx = (tall ? w * 0.475 : Math.min(w * 0.435, 540)) - inset;
  const ry = h * (tall ? 0.385 : 0.355) - inset * 0.8;
  const lean = tall ? 0.045 : 0.085;
  const power = tall ? 0.7 : 0.78;
  const bend = (n) => Math.sign(n) * Math.abs(n) ** power;
  const points = Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * Math.PI * 2;
    const y = bend(Math.sin(t));
    return `${(cx + bend(Math.cos(t)) * rx * (1 + lean * y)).toFixed(1)} ${(cy + y * ry + drop).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

export function holdemFeltSvg(w, h) {
  const small = isSmall(w);
  const rail = small ? 15 : 26;
  const depth = small ? 12 : 20;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
    <defs>
      <linearGradient id="hd-side" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#6b3c1f"/><stop offset="1" stop-color="#2c1408"/></linearGradient>
      <linearGradient id="hd-rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b2f45"/><stop offset=".5" stop-color="#38192c"/><stop offset="1" stop-color="#4b2438"/></linearGradient>
      <radialGradient id="hd-felt" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="var(--felt-light)"/><stop offset=".55" stop-color="var(--felt)"/><stop offset="1" stop-color="var(--felt-dark)"/></radialGradient>
      <filter id="hd-soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="${small ? 10 : 18}"/></filter>
    </defs>
    <path d="${oval(w, h, 6, depth + (small ? 12 : 22))}" fill="rgba(4,2,8,.6)" filter="url(#hd-soft)"/>
    <path d="${oval(w, h, 0, depth)}" fill="url(#hd-side)"/>
    <path d="${oval(w, h, 0)}" fill="url(#hd-rail)"/>
    <path d="${oval(w, h, rail * 0.3)}" fill="none" stroke="rgba(255,214,190,.2)" stroke-width="${rail * 0.22}"/>
    <path d="${oval(w, h, rail)}" fill="url(#hd-felt)" stroke="#c08a35" stroke-width="${small ? 2 : 3}"/>
    <path d="${oval(w, h, rail + (small ? 30 : 62))}" fill="none" stroke="rgba(255,228,170,.26)" stroke-width="1.5"/>
  </svg>`;
}
