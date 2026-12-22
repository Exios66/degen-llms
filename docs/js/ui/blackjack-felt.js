/** The blackjack table itself: wood rail, felt and printed rules, drawn to fit whatever width it gets. */

const INK = "rgba(255, 228, 170, .86)";

/** Flat on the dealer's side, curved on the players'. A narrow table curves less. */
function outline(w, h, inset) {
  const narrow = w < 640;
  const left = inset;
  const right = w - inset;
  const top = inset;
  const bottom = h - inset;
  const corner = narrow ? 22 : 34;
  const shoulder = top + (bottom - top) * (narrow ? 0.62 : 0.34);
  const drop = bottom - shoulder;
  const [k, m] = narrow ? [0.86, 0.72] : [0.62, 0.62];
  const mid = w / 2;
  const reach = (right - left) / 2;
  return `M${left} ${top + corner}Q${left} ${top} ${left + corner} ${top}H${right - corner}Q${right} ${top} ${right} ${top + corner}V${shoulder}`
    + `C${right} ${shoulder + drop * k} ${mid + reach * m} ${bottom} ${mid} ${bottom}`
    + `S${left} ${shoulder + drop * k} ${left} ${shoulder}Z`;
}

function arc(id, w, y, sag, span) {
  const x0 = w * (0.5 - span / 2);
  return `<path id="${id}" d="M${x0} ${y - sag}Q${w / 2} ${y + sag} ${w - x0} ${y - sag}" fill="none"/>`;
}

const printed = (id, text, size, extra = "") =>
  `<text font-size="${size}" text-anchor="middle" ${extra}><textPath href="#${id}" startOffset="50%">${text}</textPath></text>`;

/**
 * @param {number} w
 * @param {number} h
 * @param {{ top: number, bottom: number }} band the clear strip between the dealer's cards and the players
 * @param {boolean} hitsSoft17
 */
export function feltSvg(w, h, band, hitsSoft17) {
  const narrow = w < 640;
  const middle = (band.top + band.bottom) / 2;
  const big = Math.min(38, Math.max(19, w * 0.036), (band.bottom - band.top) / 2.7);
  const small = Math.min(19, Math.max(12.5, w * 0.018), big * 0.62);
  const sag = narrow ? 9 : Math.min(26, w * 0.022);
  const span = narrow ? 0.86 : 0.74;
  const step = big * 0.95;
  const rule = `Dealer must ${hitsSoft17 ? "hit" : "stand on"} soft 17`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
    <defs>
      <linearGradient id="bj-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5230"/><stop offset=".5" stop-color="#5c3219"/><stop offset="1" stop-color="#35190b"/></linearGradient>
      <radialGradient id="bj-felt" cx=".5" cy=".18" r=".85"><stop offset="0" stop-color="var(--felt-light)"/><stop offset=".5" stop-color="var(--felt)"/><stop offset="1" stop-color="var(--felt-dark)"/></radialGradient>
      ${arc("bj-arc-1", w, middle - step * 0.62, sag, span)}${arc("bj-arc-2", w, middle + step * 0.3, sag, span)}${arc("bj-arc-3", w, middle + step * 1.16, sag, span)}
    </defs>
    <path d="${outline(w, h, 1)}" fill="url(#bj-wood)"/>
    <path d="${outline(w, h, 5)}" fill="none" stroke="rgba(255, 214, 160, .28)" stroke-width="2"/>
    <path d="${outline(w, h, narrow ? 12 : 18)}" fill="url(#bj-felt)" stroke="#a06e23" stroke-width="2"/>
    <path d="${outline(w, h, narrow ? 20 : 30)}" fill="none" stroke="rgba(255, 228, 170, .22)" stroke-width="1.5"/>
    <g class="bj-print" fill="${INK}" font-family="var(--font-display)">
      ${printed("bj-arc-1", "Blackjack pays 3 to 2", big)}
      ${printed("bj-arc-2", rule, small * 1.12, 'opacity=".8"')}
      ${printed("bj-arc-3", "Insurance pays 2 to 1", small, 'opacity=".62"')}
    </g>
  </svg>`;
}
