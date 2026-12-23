/** Everything the phone can sound like. It follows the player's own volume and mute settings. */
import { getSetting } from "./settings.js";

/** @typedef {"classic" | "casino" | "neon" | "soft" | "urgent"} RingtoneId */

/** @type {{ id: RingtoneId, label: string, pattern: { f: number, d: number, type?: OscillatorType, gap?: number }[] }[]} */
export const RINGTONE_CATALOG = [
  { id: "classic", label: "Classic", pattern: [{ f: 440, d: 0.18 }, { f: 480, d: 0.18, gap: 0.05 }, { f: 440, d: 0.18, gap: 0.05 }] },
  { id: "casino", label: "Casino chime", pattern: [{ f: 523, d: 0.12, type: "triangle" }, { f: 659, d: 0.12, type: "triangle", gap: 0.04 }, { f: 784, d: 0.18, type: "triangle", gap: 0.04 }, { f: 1047, d: 0.3, gap: 0.06 }] },
  { id: "neon", label: "Neon", pattern: [{ f: 880, d: 0.1, type: "triangle" }, { f: 660, d: 0.1, type: "triangle", gap: 0.03 }, { f: 990, d: 0.22, type: "triangle", gap: 0.03 }] },
  { id: "soft", label: "Soft", pattern: [{ f: 330, d: 0.22 }, { f: 370, d: 0.22, gap: 0.08 }, { f: 294, d: 0.28, type: "triangle", gap: 0.08 }] },
  { id: "urgent", label: "Pit alert", pattern: [{ f: 720, d: 0.09, type: "triangle" }, { f: 540, d: 0.09, type: "triangle", gap: 0.02 }, { f: 720, d: 0.09, type: "triangle", gap: 0.02 }, { f: 540, d: 0.14, type: "triangle", gap: 0.02 }] },
];

const KEY_TONES = [[697, 1209], [697, 1336], [770, 1209], [770, 1336], [852, 1209]];

export class PhoneAudio {
  constructor() {
    this.ctx = null;
    this.gain = null;
    /** @type {ReturnType<typeof setTimeout>[]} */
    this._timers = [];
    this._getSettings = () => ({ muted: false, ringtoneId: "classic", smsSound: true });
  }

  /** @param {() => { muted?: boolean, ringtoneId?: string, smsSound?: boolean }} getter this phone's own options */
  bindSettings(getter) {
    this._getSettings = getter;
  }

  /** Browsers only allow sound after a press, so every press on the phone calls this. */
  unlock() {
    if (!this.ctx) {
      const Audio = typeof window === "undefined" ? null : window.AudioContext ?? window.webkitAudioContext;
      if (!Audio) return;
      this.ctx = new Audio();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  get muted() {
    return Boolean(this._getSettings()?.muted) || getSetting("muted");
  }

  get smsSoundEnabled() {
    return this._getSettings()?.smsSound !== false;
  }

  /** @returns {RingtoneId} */
  get ringtoneId() {
    const id = this._getSettings()?.ringtoneId;
    return RINGTONE_CATALOG.some((tone) => tone.id === id) ? id : "classic";
  }

  /** Stop dialling and ringing, including anything still to come. */
  stopLoops() {
    this._timers.splice(0).forEach((timer) => { clearTimeout(timer); clearInterval(timer); });
  }

  _beep(freq, duration, { type = "sine", at = 0, volume = 0.09 } = {}) {
    if (!this.ctx || this.muted || document.hidden) return;
    this.gain.gain.value = 0.2 * getSetting("master") * getSetting("sfx");
    const start = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(this.gain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  /** One keypad press. */
  dtmf(digitIndex = 0) {
    for (const freq of KEY_TONES[digitIndex % KEY_TONES.length]) this._beep(freq, 0.12, { volume: 0.05 });
  }

  dialTone() {
    this.stopLoops();
    this._beep(350, 0.5, { volume: 0.05 });
    this._beep(440, 0.5, { volume: 0.04 });
  }

  /** What you hear while it rings at the other end. */
  startRingback() {
    this.stopLoops();
    const ring = () => {
      this._beep(440, 0.7, { volume: 0.05 });
      this._beep(480, 0.7, { volume: 0.05 });
    };
    ring();
    this._timers.push(setInterval(ring, 2000));
  }

  playRingtone(ringtoneId = null) {
    this.stopLoops();
    const tone = RINGTONE_CATALOG.find((entry) => entry.id === (ringtoneId ?? this.ringtoneId)) ?? RINGTONE_CATALOG[0];
    let at = 0;
    for (const note of tone.pattern) {
      at += note.gap ?? 0;
      this._beep(note.f, note.d, { type: note.type, at, volume: 0.1 });
      at += note.d;
    }
  }

  connect() {
    this.stopLoops();
    this._beep(620, 0.08, { volume: 0.07 });
    this._beep(820, 0.1, { type: "triangle", at: 0.09, volume: 0.06 });
  }

  hangup() {
    this.stopLoops();
    this._beep(300, 0.08, { type: "triangle", volume: 0.07 });
    this._beep(180, 0.16, { at: 0.1, volume: 0.05 });
  }

  busy() {
    this.stopLoops();
    for (let i = 0; i < 4; i += 1) this._beep(480, 0.2, { type: "triangle", at: i * 0.45, volume: 0.05 });
  }

  smsSend() {
    if (!this.smsSoundEnabled) return;
    this._beep(980, 0.05, { type: "triangle", volume: 0.06 });
    this._beep(1200, 0.07, { at: 0.06, volume: 0.05 });
  }

  smsReceive() {
    if (!this.smsSoundEnabled) return;
    this._beep(660, 0.07, { volume: 0.07 });
    this._beep(880, 0.12, { type: "triangle", at: 0.08, volume: 0.06 });
  }

  /** Dial tone, a few keys, then ringing. Call connect() when they answer. */
  playOutboundDialSequence() {
    this.unlock();
    this.dialTone();
    this._timers.push(
      setTimeout(() => [0, 2, 4].forEach((key) => this.dtmf(key)), 400),
      setTimeout(() => this.startRingback(), 750),
    );
  }
}

/** One phone, one speaker. */
export const phoneAudio = new PhoneAudio();
