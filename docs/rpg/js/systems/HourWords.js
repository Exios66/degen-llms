/** People's greetings are written for the evening. Said earlier in the day, they follow the clock. */
const EARLIER = ["morning", "afternoon"];

/** @param {string} text @param {number} [phase] world-cycle phase: 0 dawn, 1 midday, 2 dusk, 3 late */
export function atThisHour(text, phase) {
  const now = EARLIER[phase];
  if (!text || !now) return text;
  return text.replace(/\b(Good e|E)vening(?=[,.!])/g, (was) => (was[0] === "G" ? `Good ${now}` : now[0].toUpperCase() + now.slice(1)));
}
