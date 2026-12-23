/**
 * Project credits strip (save library, lobby):
 * where the source lives, the resort walk, and the parody disclaimer.
 */

export const REPO_URL = "https://github.com/Exios66/degen-llms";

export const PARODY_DISCLAIMER =
  "Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named.";

/**
 * @param {(tag: string, attrs?: object, children?: any[]) => HTMLElement} el
 * @param {{ rpgHref?: string }} [opts]
 */
export function siteCredits(el, { rpgHref = "./rpg/" } = {}) {
  const links = [
    el("a", { className: "site-credits-link", href: rpgHref, textContent: "Walk the resort in 3D" }),
    el("a", {
      className: "site-credits-link",
      href: REPO_URL,
      target: "_blank",
      rel: "noopener",
      textContent: "Source on GitHub",
    }),
  ];
  return el("footer", { className: "site-credits" }, [
    el("nav", { className: "site-credits-links", "aria-label": "Project links" }, links),
    el("p", { className: "site-credits-disclaimer", textContent: PARODY_DISCLAIMER }),
  ]);
}
