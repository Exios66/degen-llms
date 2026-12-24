/** The pause menu with the walk's own extra: the way into photo mode, for touch and gamepad as well as the C key. */
import { touchOnly } from "../../../js/settings.js";
import { el } from "../../../js/ui/shell.js";
import { MenuOverlay } from "./MenuOverlay.js";
import { CAMERA_ICON } from "./PhotoMode.js";

export class WalkMenu extends MenuOverlay {
  _rootPage() {
    const page = super._rootPage();
    const list = page.querySelector(".menu-panel-list");
    const item = el("li", {}, [el("button", { type: "button", onclick: () => { this.close(); this.deps.onPhoto?.(); } }, [
      el("span", { className: "menu-icon", innerHTML: CAMERA_ICON }),
      el("span", { className: "menu-label" }, ["Photo mode"]),
      touchOnly() ? null : el("span", { className: "menu-detail", textContent: "C" }),
    ])]);
    // After the map: both are ways of looking at the resort.
    list.insertBefore(item, list.children[1]);
    return page;
  }
}
