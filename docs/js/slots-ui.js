/** Names and groups the slot floor uses: the aisles and the lines of a paytable. */

export const SLOT_CATEGORIES = [
  { id: "Strip Exclusive", label: "Only here" },
  { id: "Classic", label: "Classic reels" },
  { id: "Video", label: "Video slots" },
  { id: "Themed", label: "Adventures" },
  { id: "Progressive", label: "Linked jackpots" },
  { id: "High Limit", label: "High limit" },
  { id: "Salon Exclusive", label: "Salon only" },
];

/* Names that are not simply the symbol's id, or its id and an s: [one, several]. */
const SPELLED = {
  spin: ["SPIN", "SPIN symbols"], freecoin: ["gold coin", "gold coins"], glassflower: ["glass flower", "glass flowers"],
  cherry: ["cherry", "cherries"], witch: ["witch", "witches"], lotus: ["lotus", "lotuses"], glass: ["glass", "glasses"],
  cross: ["cross", "crosses"], sphinx: ["sphinx", "sphinxes"], flash: ["lightning bolt", "lightning bolts"], dice: ["dice", "pairs of dice"],
  gold: ["gold bar", "gold bars"], champagne: ["champagne", "champagne bottles"], neon: ["neon sign", "neon signs"], obsidian: ["obsidian", "obsidian shards"],
  marble: ["marble column", "marble columns"], tin: ["tin man", "tin men"], ball: ["football", "footballs"], vamp: ["vampire", "vampires"],
  mummy: ["mummy", "mummies"], jackpot: ["jackpot symbol", "jackpot symbols"], megabuck: ["Megabucks", "Megabucks symbols"], lance: ["lance", "lances"],
};
export const symbolName = (name, many = false) => SPELLED[name]?.[many ? 1 : 0] ?? (many ? `${name}s` : name);
const sentence = (text) => text.replace(/^./, (c) => c.toUpperCase());

function lineLabel(names) {
  if (new Set(names).size > 1) return sentence(names.map((n) => symbolName(n)).join(", "));
  if (names.length === 1) return `${sentence(symbolName(names[0]))} on the first reel`;
  return `${names.length === 2 ? "Two" : "Three"} ${symbolName(names[0], true)}`;
}

/**
 * The paytable, best line first: what lands, and what it pays in bets.
 * `kind` marks the jackpot and feature lines, which pay something else.
 */
export function paytableEntries(machine) {
  const row = (key, rest) => ({ key, symbols: key.split("|"), label: lineLabel(key.split("|")), ...rest });
  const lines = Object.entries(machine.paytable)
    .sort((a, b) => b[1] - a[1])
    .map(([key, pays]) => row(key, { kind: key === machine.jackpotKey ? "belowJackpot" : "line", pays }));
  if (machine.feature) lines.unshift(row(machine.feature.key, { kind: "feature", feature: machine.feature.name }));
  if (machine.jackpotKey) lines.unshift(row(machine.jackpotKey, { kind: "jackpot" }));
  return lines;
}
