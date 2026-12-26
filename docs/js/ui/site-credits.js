/**
 * Project credits strip (save library, lobby):
 * where the source lives, the resort walk, and the parody disclaimer.
 */

export const REPO_URL = "https://github.com/Exios66/degen-llms";

export const PARODY_DISCLAIMER =
  "Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named.";

/** Whose map the Las Vegas around the resort is built on. The licences ask for these words wherever it is seen; [text] or [text, address]. */
export const CITY_CREDITS = [
  [["Building outlines, heights and roads: © OpenStreetMap contributors, Microsoft and the Overture Maps Foundation, available under the Open Database License (ODbL) 1.0 - "], ["openstreetmap.org/copyright", "https://www.openstreetmap.org/copyright"], ["."]],
  [["Terrain and laser scan: U.S. Geological Survey 3DEP and SRTM, via AWS Open Data."]],
  [["Ground colour: contains modified Copernicus Sentinel data 2026."]],
];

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
    el("a", { className: "site-credits-link", href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener", textContent: "Map data © OpenStreetMap contributors" }),
  ];
  return el("footer", { className: "site-credits" }, [
    el("nav", { className: "site-credits-links", "aria-label": "Project links" }, links),
    el("p", { className: "site-credits-disclaimer", textContent: PARODY_DISCLAIMER }),
  ]);
}
