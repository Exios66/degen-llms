/** @type {number | null} */
let casinoClockStart = null;

export function startCasinoClock() {
  casinoClockStart = Date.now();
}

export function stopCasinoClock() {
  casinoClockStart = null;
}

/** @param {import("./core.js").PlayerSession} session */
export function getCasinoTimeMs(session) {
  const stored = session.casinoTimeMs ?? 0;
  if (session.slotId == null || casinoClockStart == null) return stored;
  return stored + Math.max(0, Date.now() - casinoClockStart);
}

/** @param {import("./core.js").PlayerSession} session */
export function flushCasinoTime(session) {
  if (session.slotId == null || casinoClockStart == null) return;
  session.casinoTimeMs = getCasinoTimeMs(session);
  casinoClockStart = Date.now();
}

/** Time spent playing a save, in the words its card uses. */
export function formatSaveSlotPlayTimes(ms) {
  const minutes = Math.floor((ms || 0) / 60_000);
  if (minutes < 1) return "Just started";
  return minutes < 60 ? `${minutes} min played` : `${Math.floor(minutes / 60)} h ${minutes % 60} min played`;
}
