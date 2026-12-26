/** People's greetings are written for the evening. Said earlier in the day, they follow the clock. */
const EARLIER = ["morning", "afternoon"];

/** The lines that suit an hour, of a list in which some say when: { say: line, when: [phases] }. @param {string | (string | object)[]} lines @param {number} [phase] */
export function linesAt(lines, phase) {
  return [lines].flat().filter((line) => phase == null || !line.when || line.when.includes(phase)).map((line) => line.say ?? line);
}

/** @param {string} text @param {number} [phase] world-cycle phase: 0 dawn, 1 midday, 2 dusk, 3 late */
export function atThisHour(text, phase) {
  const now = EARLIER[phase];
  if (!text || !now) return text;
  return text.replace(/\b(Good e|E)vening(?=[,.!])/g, (was) => (was[0] === "G" ? `Good ${now}` : now[0].toUpperCase() + now.slice(1)));
}
