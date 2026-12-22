/** Modal dialogs and toasts, used by the casino and the resort walk alike. */
import { el } from "./shell.js";
import { iconSvg } from "./icons.js";
import { sfx } from "../sound.js";

/** True while a modal is open, so page-level keys stand down. */
export function modalOpen() {
  return Boolean(document.querySelector("dialog.modal[open]"));
}

/**
 * @param {{ title: string, body: Node | Node[], actions?: Node[], wide?: boolean, className?: string, onClose?: () => void }} spec
 * @returns {{ node: HTMLDialogElement, close: () => void }}
 */
export function openModal({ title, body, actions = [], wide = false, className = "", onClose = null }) {
  const node = el("dialog", {
    className: `modal${wide ? " modal--wide" : ""} ${className}`.trim(),
    "aria-label": title,
  }, [
    el("div", { className: "modal__head" }, [
      el("h2", { textContent: title }),
      el("button", { type: "button", className: "icon-btn", "aria-label": "Close", innerHTML: iconSvg("close"), onclick: () => node.close() }),
    ]),
    el("div", { className: "modal__body" }, [body].flat()),
    actions.length ? el("div", { className: "modal__foot" }, actions) : null,
  ]);
  node.addEventListener("click", (e) => { if (e.target === node) node.close(); });
  // The page underneath has its own Escape and number-key handling.
  node.addEventListener("keydown", (e) => e.stopPropagation());
  node.addEventListener("close", () => { node.remove(); onClose?.(); });
  document.body.appendChild(node);
  node.showModal();
  return { node, close: () => node.close() };
}

/** Ask before something that cannot be undone. Resolves true when confirmed. */
export function confirmDialog({ title, text, confirm = "Yes", cancel = "Cancel", danger = false }) {
  return new Promise((resolve) => {
    let answer = false;
    const dialog = openModal({
      title,
      body: el("p", { textContent: text }),
      actions: [
        el("button", { type: "button", className: "btn", textContent: cancel, onclick: () => dialog.close() }),
        el("button", {
          type: "button",
          className: `btn ${danger ? "danger" : "primary"}`,
          textContent: confirm,
          onclick: () => { answer = true; dialog.close(); },
        }),
      ],
      onClose: () => resolve(answer),
    });
    dialog.node.querySelector(".modal__foot .btn:last-child").focus();
  });
}

export function toast({ title, text = "", icon = "star", ms = 4600, sound = null }) {
  let tray = document.querySelector(".toasts");
  if (!tray) {
    tray = el("div", { className: "toasts", role: "status" });
    document.body.appendChild(tray);
  }
  const node = el("div", { className: "toast" }, [
    el("span", { className: "toast__icon", innerHTML: iconSvg(icon) }),
    el("span", { className: "toast__title", textContent: title }),
    el("span", { className: "toast__text", textContent: text }),
  ]);
  tray.appendChild(node);
  while (tray.children.length > 3) tray.firstElementChild.remove();
  if (sound) sfx(sound);
  setTimeout(() => {
    node.classList.add("is-leaving");
    setTimeout(() => node.remove(), 300);
  }, ms);
}
