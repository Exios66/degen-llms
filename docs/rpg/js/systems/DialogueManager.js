/**
 * JSON-driven branching dialogue overlay.
 */
import { castForSpeaker } from "../../../js/gfx/cast.js";
import { randomGuest } from "../../../js/gfx/looks.js";
import { speakingPortrait } from "../../../js/gfx/portrait.js";
import { reducedMotion } from "../../../js/settings.js";

export class DialogueManager {
  /**
   * @param {HTMLElement} root
   * @param {{ onClose?: () => void, onFlag?: (flag: string) => void, onEncounter?: (id: string) => void, words?: (text: string) => string }} hooks `words` has the last say on any text shown
   */
  constructor(root, hooks = {}) {
    this.root = root;
    this.hooks = hooks;
    this.dialogues = {};
    this.flags = {};
    this._resolve = null;
    this._active = false;
    this._systemOnly = false;
    /** The toast on screen, and the ones waiting for it. */
    this._toast = null;
    this._toasts = [];
    this._typeDelayMs = 18;
  }

  /** @param {"slow"|"normal"|"fast"} speed */
  setTextSpeed(speed) {
    this._typeDelayMs = { slow: 34, normal: 18, fast: 6 }[speed] ?? 18;
  }

  load(dialogues) {
    this.dialogues = dialogues;
  }

  setFlags(flags) {
    this.flags = flags ?? {};
  }

  setQuestManager(qm) {
    this.questManager = qm;
  }

  isActive() {
    return this._active;
  }

  /**
   * Whether the overlay owns the player's input. A branching conversation does;
   * a system toast does not, so walking past a zone sign reads the sign without
   * stopping the player dead for the length of the toast.
   */
  isBlocking() {
    return this._active && !this._systemOnly;
  }

  _words(text) {
    return this.hooks.words?.(text) ?? text;
  }

  _buildBox({ speaker, isSystem = false }) {
    const box = document.createElement("div");
    box.className = `dialogue-box dialogue-box--tappable${isSystem ? " dialogue-box--system" : ""}`;

    const inner = document.createElement("div");
    inner.className = "dialogue-box__inner";

    const portraitWrap = document.createElement("div");
    portraitWrap.className = "dialogue-portrait-wrap";
    // Toasts from "the resort" are notices, not people: no face.
    const cast = castForSpeaker(speaker);
    if (isSystem && !cast) portraitWrap.hidden = true;
    else portraitWrap.appendChild(this._portrait(speaker ?? "guest", cast).canvas);

    const content = document.createElement("div");
    content.className = "dialogue-box__content";

    const speakerEl = document.createElement("div");
    speakerEl.className = "dialogue-speaker";
    speakerEl.textContent = isSystem && speaker === "Resort" ? "" : this._words(speaker ?? "");
    speakerEl.hidden = !speakerEl.textContent;
    content.appendChild(speakerEl);

    const textEl = document.createElement("div");
    textEl.className = "dialogue-text";
    content.appendChild(textEl);

    const advanceHint = document.createElement("div");
    advanceHint.className = "dialogue-advance";
    advanceHint.textContent = "Continue";
    content.appendChild(advanceHint);

    inner.append(portraitWrap, content);
    box.appendChild(inner);
    return { box, textEl, advanceHint, content };
  }

  /** The speaker's picture. Whoever says the next line too keeps theirs. */
  _portrait(speaker, cast) {
    if (this._face?.speaker === speaker) return this._face;
    this._face?.live.stop();
    const canvas = document.createElement("canvas");
    canvas.className = "dialogue-portrait";
    canvas.width = 220;
    canvas.height = 260;
    canvas.setAttribute("aria-hidden", "true");
    this._face = { speaker, canvas, live: speakingPortrait(canvas, cast ?? randomGuest(speaker), { still: reducedMotion() }) };
    return this._face;
  }

  /**
   * Brief non-branching toast used for map transitions and system copy.
   * @param {string} text
   * @param {{ speaker?: string, durationMs?: number, passing?: boolean }} [opts]
   *   `passing` is small talk about where you are: a newer one replaces it.
   */
  showSystemMessage(text, opts = {}) {
    if (!text) return;
    if (opts.passing) {
      this._toasts = this._toasts.filter((t) => !t.opts.passing);
      if (this._toast?.passing) this._hideToast();
    }
    if (this._active || this._held) {
      this._toasts.push({ text, opts });
      return;
    }

    this._active = true;
    this._systemOnly = true;
    this._toast = opts;
    this.root.hidden = false;
    this.root.classList.add("dialogue-overlay--toast");
    this.root.innerHTML = "";

    const { box, textEl } = this._buildBox({ speaker: opts.speaker ?? "Resort", isSystem: true });
    textEl.textContent = this._words(text);
    this.root.appendChild(box);

    // Only the toast itself swallows the tap: the rest of the screen stays live
    // so a route can be tapped while a room placard is still fading.
    box.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this._dismissSystem();
    });
    this._systemTimer = setTimeout(() => this._dismissSystem(), opts.durationMs ?? 2200);
  }

  _dismissSystem() {
    this._hideToast();
    this.hooks.onClose?.();
    this._nextToast();
  }

  _hideToast() {
    clearTimeout(this._systemTimer);
    this._systemTimer = null;
    this.root.hidden = true;
    this.root.classList.remove("dialogue-overlay--toast");
    this.root.innerHTML = "";
    this._face?.live.stop();
    this._face = null;
    this._active = false;
    this._systemOnly = false;
    this._toast = null;
  }

  /** Keep notices back while a full screen hides them, and show them when it has gone. */
  hold(held) {
    this._held = held;
    if (!held) this._nextToast();
  }

  /** Show whatever waited behind the last toast or conversation. */
  _nextToast() {
    const next = this._active || this._held ? null : this._toasts.shift();
    if (next) this.showSystemMessage(next.text, next.opts);
  }

  /**
   * Start a dialogue tree by id.
   * @returns {Promise<{ action?: string, flag?: string, encounter?: string, reputation?: Record<string, number> }>}
   */
  start(dialogueId) {
    // A conversation outranks a toast that happens to still be on screen.
    if (this._systemOnly) this._hideToast();
    if (this._active) return Promise.resolve({});
    const node = this._resolveNode(dialogueId);
    if (!node) return Promise.resolve({});

    this._active = true;
    this._appliedEffects = new WeakSet();
    this._pendingReputation = null;
    this._hadChoices = false;
    this._arriving = true;
    this.root.hidden = false;
    return new Promise((resolve) => {
      this._resolve = resolve;
      this._renderNode(node);
    });
  }

  /**
   * Follow a node id, honoring node-level gates. A node whose gate fails hands
   * off to its `elseNext`, which is how NPCs say something different once a
   * quest has moved on.
   * @param {string} id
   */
  _resolveNode(id, depth = 0) {
    const node = this.dialogues[id];
    if (!node || depth > 8) return node ?? null;
    if (!this._nodeVisible(node)) {
      return node.elseNext ? this._resolveNode(node.elseNext, depth + 1) : null;
    }
    return node;
  }

  _nodeVisible(node) {
    if (node.requiresFlag && !this.flags[node.requiresFlag]) return false;
    if (node.unlessFlag && this.flags[node.unlessFlag]) return false;
    if (node.requiresQuestStage && this.questManager) {
      if (!this.questManager.meets(node.requiresQuestStage)) return false;
    }
    return true;
  }

  close(result = {}) {
    this._cleanupKeys?.();
    this._cleanupKeys = null;
    this._hideToast();
    const resolve = this._resolve;
    this._resolve = null;
    // Callers use hadChoices to tell "declined the offer" from "was never asked".
    if (resolve) resolve({ ...result, hadChoices: Boolean(this._hadChoices) });
    this.hooks.onClose?.();
    this._nextToast();
  }

  _renderNode(node) {
    this._cleanupKeys?.();
    this._cleanupKeys = null;
    this.root.innerHTML = "";
    this._currentNode = node;

    const { box, textEl, advanceHint, content } = this._buildBox({
      speaker: node.speaker ?? "",
    });
    // The box slides in once, with the first line; the next lines only change its words.
    box.classList.toggle("is-arriving", this._arriving);
    this._arriving = false;
    this.root.appendChild(box);

    const fullText = this._words(node.text ?? "");
    let idx = 0;
    let typing = true;
    let typeTimer = null;

    const typeTick = () => {
      if (!typing || !this._active) return;
      if (idx <= fullText.length) {
        textEl.textContent = fullText.slice(0, idx);
        this._face?.live.say(fullText[idx - 1] ?? " ");
        idx += 1;
        if (idx <= fullText.length) {
          typeTimer = setTimeout(typeTick, this._typeDelayMs);
        } else {
          typing = false;
          this._afterText(node, box, advanceHint, content);
        }
      }
    };

    const skipType = () => {
      if (typing) {
        clearTimeout(typeTimer);
        typing = false;
        textEl.textContent = fullText;
        this._afterText(node, box, advanceHint, content);
      }
    };

    this._choices = null;
    this._keyHandler = (e) => {
      if (!this._active) return;
      if (!typing && this._choices?.length && this._choiceKey(e)) return;
      if (["Enter", " ", "e", "E", "Escape"].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (typing) skipType();
        else this._advance(node);
      }
    };
    window.addEventListener("keydown", this._keyHandler, true);

    // The overlay covers the screen, so a tap anywhere reads the next line:
    // a thumb should not have to find the box.
    const onPointer = (e) => {
      if (!this._active) return;
      if (e.target.closest("button")) return;
      e.preventDefault();
      if (typing) skipType();
      else if (!node.choices?.length) this._advance(node);
    };
    this.root.addEventListener("pointerdown", onPointer);

    const keyHandler = this._keyHandler;
    this._cleanupKeys = () => {
      typing = false;
      clearTimeout(typeTimer);
      window.removeEventListener("keydown", keyHandler, true);
      this.root.removeEventListener("pointerdown", onPointer);
    };
    typeTick();
  }

  /** Arrow keys or W/S move, digits pick, Enter confirms, Esc takes the last answer. */
  _choiceKey(e) {
    const list = this._choices;
    const move = { ArrowDown: 1, s: 1, S: 1, ArrowUp: -1, w: -1, W: -1 }[e.key];
    const digit = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1;
    if (move) this._highlight((this._choiceIndex + move + list.length) % list.length);
    else if (digit >= 0 && digit < list.length) list[digit].pick();
    else if (["Enter", " ", "e", "E"].includes(e.key)) list[this._choiceIndex].pick();
    else if (e.key === "Escape") list[list.length - 1].pick();
    else return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  }

  _highlight(index) {
    this._choiceIndex = index;
    this._choices.forEach(({ btn }, i) => btn.classList.toggle("is-selected", i === index));
    this._choices[index]?.btn.focus?.({ preventScroll: true });
  }

  _choiceVisible(choice) {
    if (choice.requiresFlag && !this.flags[choice.requiresFlag]) return false;
    if (choice.unlessFlag && this.flags[choice.unlessFlag]) return false;
    if (choice.requiresQuestStage && this.questManager) {
      if (!this.questManager.meets(choice.requiresQuestStage)) return false;
    }
    return true;
  }

  _afterText(node, box, advanceHint, content) {
    this._face?.live.hush();
    if (node.choices?.length) {
      advanceHint.hidden = true;
      const ul = document.createElement("ul");
      ul.className = "dialogue-choices";
      this._hadChoices = true;
      this._choices = [];
      for (const choice of node.choices) {
        if (!this._choiceVisible(choice)) continue;
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = choice.label;
        btn.onclick = (e) => {
          e.stopPropagation();
          this._pickChoice(choice);
        };
        btn.onpointerenter = () => this._highlight(this._choices.findIndex((c) => c.btn === btn));
        this._choices.push({ btn, pick: () => this._pickChoice(choice) });
        li.appendChild(btn);
        ul.appendChild(li);
      }
      content.appendChild(ul);
      if (this._choices.length) this._highlight(0);
    }
  }

  _pickChoice(choice) {
    this._applyNodeEffects(this._currentNode);
    this._applyNodeEffects(choice);
    if (choice.encounter) {
      this._cleanupKeys?.();
      this.close({
        action: "encounter",
        encounter: choice.encounter,
        flag: choice.setFlag,
        reputation: this._takeReputation(),
      });
      this.hooks.onEncounter?.(choice.encounter);
      return;
    }
    if (choice.next) {
      const next = this._resolveNode(choice.next);
      if (next) {
        this._renderNode(next);
      } else {
        this._finish(choice);
      }
    } else {
      this._finish(choice);
    }
  }

  _advance(node) {
    if (node.choices?.length) return;
    if (node.next) {
      this._applyNodeEffects(node);
      const next = this._resolveNode(node.next);
      if (next) this._renderNode(next);
      else this._finish(node);
    } else if (node.encounter) {
      this._applyNodeEffects(node);
      const reputation = this._takeReputation();
      this._cleanupKeys?.();
      this.close({ action: "encounter", encounter: node.encounter, reputation });
      this.hooks.onEncounter?.(node.encounter);
    } else {
      this._finish(node);
    }
  }

  _applyNodeEffects(node) {
    if (!node || this._appliedEffects?.has(node)) return;
    this._appliedEffects?.add(node);
    if (node.setFlag) {
      this.flags[node.setFlag] = true;
      this.hooks.onFlag?.(node.setFlag);
    }
    if (node.giveItem) this.hooks.onItem?.(node.giveItem);
    if (node.startQuest) this.questManager?.start(node.startQuest);
    if (node.reputation) {
      this._pendingReputation ??= {};
      for (const [key, value] of Object.entries(node.reputation)) {
        this._pendingReputation[key] = (this._pendingReputation[key] ?? 0) + value;
      }
    }
  }

  _takeReputation() {
    const reputation = this._pendingReputation;
    this._pendingReputation = null;
    return reputation;
  }

  _finish(node) {
    this._applyNodeEffects(node);
    const reputation = this._takeReputation();
    this._cleanupKeys?.();
    this.close({ action: "close", flag: node.setFlag, reputation });
  }
}
