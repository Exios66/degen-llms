/** The phone's people: contacts, message threads and calls. Each screen returns `{ title, content }`. */
import {
  advanceCall, advanceDialogue, connectCall, endCall, formatMessageTime, getActiveCallNode, getActiveDialogueChoices, getContactDef, getRapportSummary, getTextOptions,
  getThread, listUnlockedContacts, markThreadRead, sendText, startCall, startRideshareCall, startWrongNumberCall, syncContactIntros, WRONG_NUMBER,
} from "./phone-contacts.js";
import { isHeightenedIntoxication } from "./intoxication-effects.js";
import { handset } from "./phone-art.js";
import { phoneAudio } from "./phone-audio.js";
import { spoken } from "./phone-screens.js";
import { el } from "./ui/shell.js";

const line = (text, className = "") => el("p", { className, textContent: text });
const RING_MS = 1600;

/** Number the replies you can pick with the keyboard. */
const reply = (label, className, i, run) => el("button", { type: "button", className, "data-reply": "", onclick: () => { phoneAudio.unlock(); run(); } }, [label, i < 9 ? el("kbd", { "aria-hidden": "true", textContent: String(i + 1) }) : null]);

function dial(phone, start) {
  phoneAudio.unlock();
  const result = start();
  if (!result.ok) {
    phoneAudio.busy();
    phone._showToast({ title: "No answer", body: result.message ?? "Try again in a moment." });
    return;
  }
  phoneAudio.playOutboundDialSequence();
  const contactId = result.contactId ?? phone._threadContactId;
  phone._callContactId = contactId;
  phone._threadContactId = result.stranger ? null : contactId;
  phone._screen = "call";
  phone._changed();
  clearTimeout(phone._callConnectTimer);
  phone._callConnectTimer = setTimeout(() => {
    phone._callConnectTimer = null;
    if (phone._callContactId !== contactId || phone._screen !== "call") return;
    connectCall(phone.session, contactId);
    phoneAudio.connect();
    phone._changed();
  }, RING_MS);
}

function hangUp(phone) {
  phoneAudio.hangup();
  const stranger = getActiveCallNode(phone.session, phone._callContactId)?.treeId === "wrong_number";
  endCall(phone.session, phone._callContactId);
  phone._callContactId = null;
  phone._screen = stranger ? "connect" : "thread";
  phone._changed();
}

function connect(phone) {
  const { session } = phone;
  syncContactIntros(session);
  const people = listUnlockedContacts(session).map((contact) => {
    const messages = getThread(session, contact.id)?.messages ?? [];
    return { contact, last: messages.at(-1), unread: messages.filter((message) => message.dir === "in" && !message.read).length };
  }).sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0) || (b.last?.timestamp ?? "").localeCompare(a.last?.timestamp ?? ""));
  return { title: "Connect", content: [
    ...people.map(({ contact, last, unread }) => el("button", { type: "button", className: "rewards-contact-row", onclick: () => {
      phone._threadContactId = contact.id;
      markThreadRead(session, contact.id);
      phone._screen = "thread";
      phone._changed();
    } }, [
      phone.face(contact),
      el("span", {}, [el("strong", { textContent: contact.resolveName(session) }), el("small", { textContent: last ? spoken(last.body) : contact.resolveRole(session) })]),
      unread ? el("b", { className: "rewards-contact-unread", textContent: String(unread) }) : null,
    ])),
    el("div", { className: "phone-dial" }, [
      el("button", { type: "button", className: "phone-action is-quiet", textContent: "Call a car", onclick: () => dial(phone, () => startRideshareCall(session)) }),
      el("button", { type: "button", className: "phone-action is-quiet", textContent: `Dial ${WRONG_NUMBER.number}`, onclick: () => dial(phone, () => startWrongNumberCall(session)) }),
    ]),
    line("You get a number from everybody you meet. Go and meet people.", "phone-note"),
  ] };
}

const callNote = (body) => (body.startsWith("[Wrong #]") ? "Wrong number, " : body.startsWith("[Call]") ? "On a call, " : "");

const heading = (phone, contact) => el("div", { className: "phone-who" }, [
  phone.face(contact), el("div", {}, [el("strong", { textContent: contact.resolveName(phone.session) }), line(contact.resolveRole(phone.session))]),
]);

function thread(phone) {
  const { session } = phone;
  const contactId = phone._threadContactId;
  const contact = contactId ? getContactDef(session, contactId) : null;
  if (!contact) return { title: "Connect", content: [line("Nobody here. Go back and pick a contact.", "phone-note")] };
  const { messages = [] } = getThread(session, contactId) ?? {};
  if (messages.some((message) => message.dir === "in" && !message.read)) {
    markThreadRead(session, contactId);
    phone.onPersist();
  }
  const { rapport, band } = getRapportSummary(session, contactId);
  const after = (result) => {
    if (!result.ok) { phone._showToast({ title: "Not sent", body: result.message ?? "" }); return; }
    phoneAudio.smsSend();
    phoneAudio.smsReceive();
    if (result.effectNotes?.length) phone._showToast({ title: contact.resolveName(session), body: `${result.effectNotes.join(". ")}.` });
    phone._changed();
  };
  const talk = getActiveDialogueChoices(session, contactId);
  const answers = talk?.choices?.length
    ? talk.choices.map((choice, i) => reply(choice.label, "rewards-dialogue-choice", i, () => after(advanceDialogue(session, contactId, i, phone._phoneEffectHooks()))))
    : [el("div", { className: "rewards-text-options" }, getTextOptions(session, contactId).map((option, i) => reply(option.label, `rewards-text-option${option.intoxHidden ? " rewards-text-option--intox" : ""}`, i, () => after(sendText(session, contactId, option.key, phone._phoneEffectHooks())))))];
  return { title: contact.resolveName(session), atEnd: true, content: [
    el("div", { className: "phone-who" }, [
      phone.face(contact),
      el("div", {}, [line(contact.resolveRole(session)), el("p", { className: "rewards-rapport-line" }, [band.label, el("i", { style: `--v:${rapport}%` })])]),
      el("div", { className: "rewards-thread-actions" }, talk?.choices?.length ? [] : [el("button", { type: "button", onclick: () => dial(phone, () => startCall(session, contactId)) }, [el("span", { innerHTML: handset() }), "Call"])]),
    ]),
    el("div", { className: "rewards-thread-log", role: "log" }, messages.length ? messages.slice(-14).map((message) => el("div", { className: `rewards-msg rewards-msg--${message.dir}${message.body.startsWith("[") ? " is-call" : ""}` }, [
      el("span", { textContent: spoken(message.body) }), el("time", { textContent: `${callNote(message.body)}${formatMessageTime(message.timestamp)}` }),
    ])) : line("No messages yet.", "phone-note")),
    isHeightenedIntoxication(session) && !talk ? line("You have had a few. Some of these you would not normally send.", "phone-note") : null,
    el("div", { className: "phone-replies" }, answers),
  ] };
}

function call(phone) {
  const { session } = phone;
  const contactId = phone._callContactId;
  const contact = contactId ? getContactDef(session, contactId) : null;
  const node = contactId ? getActiveCallNode(session, contactId) : null;
  if (!contact || !node) return { title: "Call ended", content: [line(phone._lastWords ?? "", "rewards-call-line"), line("They have hung up.", "phone-note")] };
  const stranger = node.treeId === "wrong_number";
  const who = stranger ? { id: "stranger", resolveName: () => WRONG_NUMBER.number, resolveRole: () => "You do not know this number" } : contact;
  const say = (i) => {
    phoneAudio.dtmf(i);
    const result = advanceCall(session, contactId, i, phone._phoneEffectHooks());
    if (result.egg) phone._showToast({ title: "You found something", body: "Not everybody hears that." });
    else if (result.effectNotes?.length) phone._showToast({ title: who.resolveName(session), body: `${result.effectNotes.join(". ")}.` });
    if (result.ended) {
      phoneAudio.hangup();
      phone._callContactId = null;
      phone._lastWords = result.response;
      if (!stranger) phone._screen = "thread";
    }
    phone._changed();
    if (result.ended) phone._flushStripDispatchPending();
  };
  return { title: node.phase === "connecting" ? "Calling" : "On a call", content: [
    el("div", { className: `phone-call${node.phase === "connecting" ? " rewards-call-connecting" : ""}` }, [heading(phone, who), node.phase === "connecting" ? line("Ringing") : null]),
    ...(node.phase === "connecting" ? [] : [
      el("p", { className: "rewards-call-line", role: "status", textContent: node.text }),
      el("div", { className: "phone-replies" }, (node.choices ?? []).map((choice, i) => reply(choice.label, "rewards-call-choice", i, () => say(i)))),
    ]),
    el("button", { type: "button", className: "rewards-call-hangup", onclick: () => hangUp(phone) }, [el("span", { innerHTML: handset() }), "Hang up"]),
  ] };
}

export const CHAT_SCREENS = { connect, thread, call };
