/**
 * Lets a test hear the game faster than real time. Loaded before the page's own
 * scripts, it swaps the audio context for an offline one and the timers for a
 * clock that moves with it, so every note, fade and stop lands where it would live.
 *
 *   const take = await window.hear(30, [[0, () => setScene("pool")], [10, () => setScene("casino")]]);
 */
(() => {
  const RATE = 44100;
  const STEP = 0.05;
  const Offline = window.OfflineAudioContext;
  const live = { set: window.setTimeout.bind(window) };
  let clock = null;

  function fakeTimers() {
    let now = 0;
    let next = 1;
    const timers = new Map();
    const kept = [window.setTimeout, window.clearTimeout, window.setInterval, window.clearInterval];
    const add = (every) => (fn, ms = 0) => { timers.set(next, { fn, at: now + ms / 1000, every: every ? Math.max(0.004, ms / 1000) : 0 }); return next++; };
    window.setTimeout = add(false);
    window.setInterval = add(true);
    window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
    return {
      runTo(time) {
        for (;;) {
          const [id, due] = [...timers].filter(([, t]) => t.at <= time).sort((a, b) => a[1].at - b[1].at)[0] ?? [];
          if (!due) break;
          now = Math.max(now, due.at);
          if (due.every) due.at = now + due.every; else timers.delete(id);
          due.fn();
        }
        now = time;
      },
      count: () => timers.size,
      restore() { [window.setTimeout, window.clearTimeout, window.setInterval, window.clearInterval] = kept; },
    };
  }

  /**
   * @param {number} seconds
   * @param {[number, () => void][]} cues what happens when; a cue at 0 runs before the first sound
   * @returns {Promise<{ left: Float32Array, right: Float32Array, rate: number, timers: number }>}
   */
  window.hear = async (seconds, cues) => {
    const ctx = clock?.ctx ?? null;
    if (!ctx) throw new Error("the page has not opened its sound yet: call window.hearing() first");
    const timers = clock.timers;
    const todo = [...cues].sort((a, b) => a[0] - b[0]);
    const cue = (time) => { while (todo.length && todo[0][0] <= time) todo.shift()[1](); };
    for (let k = 1; k * STEP < seconds; k++) {
      const time = k * STEP;
      ctx.suspend(time).then(() => { timers.runTo(time); cue(time); ctx.go(); });
    }
    cue(0);
    const buffer = await ctx.startRendering();
    const waiting = timers.count();
    timers.restore();
    clock = null;
    return { left: buffer.getChannelData(0), right: buffer.getChannelData(1), rate: RATE, timers: waiting };
  };

  /** Arm the next take: the first audio context the page opens will be the offline one. */
  window.hearing = (seconds) => {
    // Another thread keeps real time, so here the page writes its loops itself.
    window.Worker = undefined;
    window.AudioContext = window.webkitAudioContext = function OfflineLive() {
      const ctx = new Offline(2, Math.ceil(RATE * seconds), RATE);
      ctx.go = Offline.prototype.resume.bind(ctx);
      Object.defineProperty(ctx, "state", { get: () => "running" });
      ctx.resume = async () => {};
      ctx.suspend = Offline.prototype.suspend.bind(ctx);
      clock = { ctx, timers: fakeTimers() };
      return ctx;
    };
    return live;
  };
})();
