/**
 * Project credits strip for the web terminal (save library, hub, farewell):
 * where the source lives, the Pixel RPG, and the parody disclaimer.
 */

export const REPO_URL = "https://github.com/Exios66/degen-llms";

export const PARODY_DISCLAIMER =
  "Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named.";

/**
 * @param {(tag: string, attrs?: object, children?: any[]) => HTMLElement} el
 * @param {{ onGuide?: () => void, rpgHref?: string }} [opts]
 */
export function siteCredits(el, { onGuide = null, rpgHref = "./rpg/" } = {}) {
  const links = [
    el("a", { className: "site-credits-link", href: rpgHref, textContent: "Play the Pixel RPG" }),
    el("a", {
      className: "site-credits-link",
      href: REPO_URL,
      target: "_blank",
      rel: "noopener",
      textContent: "Source on GitHub",
    }),
  ];
  if (onGuide) {
    links.push(el("button", {
      type: "button",
      className: "site-credits-link site-credits-link--button",
      textContent: "Casino Guide",
      onclick: onGuide,
    }));
  }
  return el("footer", { className: "site-credits" }, [
    el("p", { className: "site-credits-blurb", textContent: "A satirical Vegas resort sim — vanilla-JS terminal + Phaser 3 pixel RPG." }),
    el("nav", { className: "site-credits-links", "aria-label": "Project links" }, links),
    el("p", { className: "site-credits-disclaimer", textContent: PARODY_DISCLAIMER }),
  ]);
}
