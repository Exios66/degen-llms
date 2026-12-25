/** Which pieces an outfit and a head of hair are made of, and in what colours. Plain data and small choices; figures.js sews them together. */

const first = (has, ...names) => names.find(has) ?? names.at(-1);

/** Roots and stubble under each style: how strongly the scalp takes the colour of the hair (0..255). */
const SCALP = { bald: 0, balding: 70, buzz: 235 };
const BEARD = { stubble: 120, short: 215, full: 235, goatee: 120, moustache: 60, handlebar: 60 };

/** @param {object} look @param {{ sex: string, femme: boolean, pick: number, roll: () => number, has: (name: string) => boolean }} who */
export function dress(look, { sex, femme, has }) {
  const pieces = [{ piece: `${sex}_head` }, { piece: `${sex}_hands` }];
  if (femme) pieces.push({ piece: "f_gown_halter" });
  else if (has("m_tee") && ["tee", "hoodie", "jersey"].includes(look.outfit)) pieces.push({ piece: "m_tee" }, { piece: "m_jeans", paint: { cloth: 0x39465e } }, { piece: "m_shoe_sneaker" });
  else pieces.push({ piece: "m_tux", paint: { bow: "black", trousers: ["color", 0.8] } }, { piece: "m_shoe_oxford", paint: { leather: "black", laces: "black" } });
  const style = look.hairstyle ?? "short";
  if (style !== "bald") pieces.push({ piece: first(has, `${sex}_hair_${style}`, femme ? "f_hair_updo" : "m_hair_side") });
  const beard = look.beard === true ? "full" : look.beard || null;
  return { pieces, marks: [0, 225, beard ? BEARD[beard] ?? 120 : femme ? 0 : 26, SCALP[style] ?? 200] };
}
