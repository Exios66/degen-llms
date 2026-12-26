/** Drawn furniture for the arcade screens: tickets, cabinets and the prize shelf. */

let ids = 0;

export function ticketSvg() {
  return '<svg class="arc-ticket" viewBox="0 0 34 20" aria-hidden="true"><path d="M2 1h30a1 1 0 0 1 1 1v5a3 3 0 0 0 0 6v5a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1v-5a3 3 0 0 0 0-6V2a1 1 0 0 1 1-1z" fill="#f2b04f" stroke="#a2601c"/><path d="M8 3v14M26 3v14" stroke="#a2601c" stroke-width="1" stroke-dasharray="1.6 1.6"/><path d="m17 4.6 1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="#8c3a1c"/></svg>';
}

const SIDE_ART = {
  strip_cross: '<g fill="none" stroke="#ffd98a" stroke-width="5"><path d="M0 330 60 300M0 366 60 336M0 402 60 372"/></g><path d="M12 262q20-34 36 0l4 10H8z" fill="#ffd98a"/><circle cx="18" cy="274" r="6" fill="#1a0d1c"/><circle cx="43" cy="274" r="6" fill="#1a0d1c"/>',
  neon_invaders: '<g fill="#ffd98a"><path d="m30 232 7 16 17 2-13 12 4 17-15-9-15 9 4-17-13-12 17-2z"/><path d="m16 316 4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z"/><path d="m42 360 4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z"/></g>',
  high_roller_breakout: '<g fill="#fff0cd"><path d="M30 236c14 14 20 18 20 28a10 10 0 0 1-17 7c0 6 2 9 5 12H22c3-3 5-6 5-12a10 10 0 0 1-17-7c0-10 6-14 20-28z"/></g><path d="M30 370C14 356 8 348 8 338a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 10-6 18-22 32z" fill="#ff7a5c"/>',
  showgirl_beat: '<g fill="#ffd98a"><path d="M20 236v44a10 8 0 1 0 5 7v-38l22-6v28a10 8 0 1 0 5 7v-50z"/><path d="M30 332q24 14 0 76-24-62 0-76z" opacity=".8"/></g>',
};

const BODY = {
  strip_cross: ["#7a1f4e", "#3a0d2c", "#f7669a"],
  neon_invaders: ["#12605f", "#082f35", "#34c3bf"],
  high_roller_breakout: ["#7a4a14", "#3a1f0c", "#ffd98a"],
  showgirl_beat: ["#8a2a22", "#3f0f16", "#ff7a5c"],
};

const CONTROLS = {
  strip_cross: '<g><ellipse cx="150" cy="370" rx="17" ry="6" fill="#0b0610"/><path d="M147 368V344h6v24z" fill="#c9ced8"/><circle cx="150" cy="340" r="11" fill="#d02c52"/><circle cx="146" cy="336" r="3.4" fill="#ffc6d2"/></g>',
  neon_invaders: '<g><ellipse cx="105" cy="370" rx="15" ry="5.5" fill="#0b0610"/><path d="M102 368V346h6v22z" fill="#c9ced8"/><circle cx="105" cy="342" r="10" fill="#d02c52"/><circle cx="102" cy="338" r="3" fill="#ffc6d2"/></g><g><ellipse cx="182" cy="366" rx="14" ry="6.5" fill="#0b0610"/><ellipse cx="182" cy="362" rx="12" ry="5.6" fill="#ffd98a"/><ellipse cx="216" cy="366" rx="14" ry="6.5" fill="#0b0610"/><ellipse cx="216" cy="362" rx="12" ry="5.6" fill="#34c3bf"/></g>',
  high_roller_breakout: '<g><ellipse cx="150" cy="364" rx="25" ry="11" fill="#0b0610"/><ellipse cx="150" cy="359" rx="22" ry="9.5" fill="#d8dce4"/><ellipse cx="150" cy="357" rx="17" ry="7" fill="#9aa0ac"/><ellipse cx="160" cy="355" rx="3.4" ry="1.7" fill="#4a505c"/></g><ellipse cx="208" cy="366" rx="13" ry="6" fill="#0b0610"/><ellipse cx="208" cy="362" rx="11" ry="5.2" fill="#ff7a5c"/>',
  showgirl_beat: ["#f7669a", "#ffd98a", "#34c3bf", "#ff7a5c"].map((c, i) => `<ellipse cx="${96 + i * 36}" cy="367" rx="16" ry="7.5" fill="#0b0610"/><ellipse cx="${96 + i * 36}" cy="362.5" rx="14" ry="6.6" fill="${c}"/><ellipse cx="${92 + i * 36}" cy="360.5" rx="5" ry="1.8" fill="#fff" opacity=".55"/>`).join(""),
};

/** A cabinet seen from the front, 300 by 575. The screen window is left empty for the live picture. */
export function cabinetSvg(game) {
  const id = `cab${(ids += 1)}`;
  const [light, dark, glow] = BODY[game.id];
  const size = game.title.length > 16 ? 28 : game.title.length > 13 ? 33 : 40;
  const bulbs = Array.from({ length: 13 }, (_, i) => `<circle cx="${36 + i * 19}" cy="20" r="2.6" class="arc-bulb" style="--i:${i}"/><circle cx="${36 + i * 19}" cy="86" r="2.6" class="arc-bulb" style="--i:${i + 1}"/>`).join("");
  return `<svg class="arc-cab__svg" viewBox="0 0 300 575" aria-hidden="true">
    <defs>
      <linearGradient id="${id}b" x1="0" x2="1"><stop stop-color="${dark}"/><stop offset=".16" stop-color="${light}"/><stop offset=".5" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2d1036"/><stop offset="1" stop-color="#14071c"/></linearGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0cd"/><stop offset=".5" stop-color="#e2ac4a"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient>
      <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2f1f3a"/><stop offset="1" stop-color="#170c1f"/></linearGradient>
      <radialGradient id="${id}g"><stop stop-color="${glow}" stop-opacity=".62"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
      <filter id="${id}n" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <ellipse cx="150" cy="560" rx="146" ry="15" fill="#05020a" opacity=".6"/>
    <ellipse cx="150" cy="556" rx="140" ry="34" fill="url(#${id}g)" opacity=".55"/>
    <path d="M18 12Q18 4 26 4H274Q282 4 282 12V96L272 110V368L292 400V422L276 434V558H24V434L8 422V400L28 368V110L18 96Z" fill="url(#${id}b)"/>
    <path d="M18 12Q18 4 26 4H274Q282 4 282 12V96L272 110V368L292 400V422L276 434V558H24V434L8 422V400L28 368V110L18 96Z" fill="none" stroke="url(#${id}t)" stroke-width="4"/>
    <rect x="28" y="12" width="244" height="82" rx="7" fill="url(#${id}m)" stroke="url(#${id}t)" stroke-width="2.5"/>
    <ellipse cx="150" cy="54" rx="120" ry="34" fill="url(#${id}g)"/>
    ${bulbs}
    <g font-family="Yellowtail, cursive" font-size="${size}" text-anchor="middle">
      <text x="150" y="66" fill="${glow}" filter="url(#${id}n)">${game.title}</text>
      <text x="150" y="66" fill="#fff6e6" stroke="${glow}" stroke-width="1.6" paint-order="stroke">${game.title}</text>
    </g>
    <path d="M36 102H264V368H36Z" fill="#0a0510"/>
    <path d="M36 102H264L246 112H54Z" fill="#2a1a34"/><path d="M36 102 54 112V363L36 368Z" fill="#1c1025"/><path d="M264 102 246 112V363L264 368Z" fill="#120918"/>
    <path d="M30 370H270L290 402V416H10V402Z" fill="url(#${id}p)" stroke="url(#${id}t)" stroke-width="2.4"/>
    <g transform="translate(0 38)">${CONTROLS[game.id]}</g>
    <g transform="translate(37 304) scale(.62)">${SIDE_ART[game.id]}</g><g transform="translate(263 304) scale(-.62 .62)">${SIDE_ART[game.id]}</g>
    <g transform="translate(0 38)">
    <rect x="88" y="404" width="124" height="96" rx="7" fill="#1a1022" stroke="url(#${id}t)" stroke-width="2.4"/>
    <g><rect x="104" y="418" width="38" height="50" rx="4" fill="#0c0612" stroke="#8a5a1c"/><rect x="158" y="418" width="38" height="50" rx="4" fill="#0c0612" stroke="#8a5a1c"/>
    <rect x="110" y="424" width="26" height="20" rx="3" fill="#c8203a" class="arc-coin"/><rect x="164" y="424" width="26" height="20" rx="3" fill="#c8203a" class="arc-coin"/>
    <rect x="121.500" y="427" width="3" height="14" rx="1.500" fill="#2a060e"/><rect x="175.500" y="427" width="3" height="14" rx="1.500" fill="#2a060e"/>
    <rect x="113" y="452" width="20" height="10" rx="2" fill="#2f2038"/><rect x="167" y="452" width="20" height="10" rx="2" fill="#2f2038"/></g>
    <circle cx="150" cy="484" r="5" fill="url(#${id}t)"/><path d="M149 484h2v5h-2z" fill="#3a1f0c"/>
    <rect x="24" y="508" width="252" height="13" fill="#0c0612"/></g>
  </svg>`;
}

const PRIZES = {
  welcome_refill: '<path d="M26 26h48l-7 26q-3 12-17 12t-17-12z" fill="#ffd9a0" opacity=".45"/><path d="M29 36h42l-5 17q-3 10-16 10t-16-10z" fill="#ff7a5c"/><path d="M47 63h6v17h-6z" fill="#fff0cd" opacity=".7"/><ellipse cx="50" cy="83" rx="17" ry="4" fill="#fff0cd" opacity=".8"/><path d="M62 20 50 52" stroke="#8ee9df" stroke-width="3"/><circle cx="72" cy="26" r="10" fill="#ffb54a"/><circle cx="72" cy="26" r="6.500" fill="#ffe0a0"/>',
  slot_voucher: '<g transform="rotate(-8 50 50)"><rect x="12" y="30" width="76" height="42" rx="5" fill="#fff0cd"/><rect x="16" y="34" width="68" height="34" rx="3" fill="none" stroke="#a06e23" stroke-width="1.600"/><g fill="#c8203a"><path d="M24 42h13v4l-6 16h-6l6-15h-7zM44 42h13v4l-6 16h-6l6-15h-7zM64 42h13v4l-6 16h-6l6-15h-7z"/></g></g>',
  chips_50: '<g><ellipse cx="50" cy="76" rx="24" ry="8" fill="#0a3f26"/><path d="M26 66v10h48V66z" fill="#1f7a4c"/><ellipse cx="50" cy="66" rx="24" ry="8" fill="#2a9a62"/><path d="M26 54v10h48V54z" fill="#1f7a4c"/><path d="M31 55v9M45 60v9M58 60v9M69 55v9M31 67v9M45 72v9M58 72v9M69 67v9" stroke="#fff0cd" stroke-width="4"/><ellipse cx="50" cy="54" rx="24" ry="8" fill="#34b577"/><ellipse cx="50" cy="54" rx="14" ry="4.600" fill="none" stroke="#fff0cd" stroke-width="1.600"/></g>',
  chips_150: '<g><path d="M14 58v20q15 8 30 0V58z" fill="#23202c"/><ellipse cx="29" cy="58" rx="15" ry="5.500" fill="#47425a"/><path d="M34 40v42q16 8 32 0V40z" fill="#b3263e"/><ellipse cx="50" cy="40" rx="16" ry="6" fill="#dc4c62"/><path d="M58 52v28q15 8 30 0V52z" fill="#1f7a4c"/><ellipse cx="73" cy="52" rx="15" ry="5.500" fill="#34b577"/><g stroke="#fff0cd" stroke-width="3.400"><path d="M20 64v5M29 66v5M38 64v5M20 74v5M29 76v5M41 48v6M50 50v6M60 48v6M41 60v6M50 62v6M60 60v6M41 72v6M50 74v6M66 59v5M74 61v5M83 59v5M66 70v5M74 72v5M83 70v5"/></g></g>',
  keepsake_token: '<circle cx="50" cy="51" r="32" fill="#8a5a1c"/><circle cx="50" cy="48" r="32" fill="#e2ac4a"/><circle cx="50" cy="48" r="26" fill="none" stroke="#8a5a1c" stroke-width="2"/><path d="m50 28 6 13 14 1.500-10.500 9.600 3 14-12.500-7.200-12.500 7.200 3-14L30 42.500 44 41z" fill="#8a5a1c"/><path d="M26 34a28 28 0 0 1 20-13" stroke="#fff0cd" stroke-width="3" stroke-linecap="round" fill="none"/>',
  keepsake_dice: '<path d="M36 40Q44 8 52 8t14 34" fill="none" stroke="#fff0cd" stroke-width="2.400"/><g transform="rotate(-9 34 58)"><rect x="14" y="38" width="38" height="38" rx="9" fill="#f7669a"/><g fill="#fff0cd"><circle cx="24" cy="48" r="3.800"/><circle cx="42" cy="48" r="3.800"/><circle cx="33" cy="57" r="3.800"/><circle cx="24" cy="66" r="3.800"/><circle cx="42" cy="66" r="3.800"/></g></g><g transform="rotate(12 68 62)"><rect x="50" y="43" width="36" height="36" rx="9" fill="#34c3bf"/><g fill="#fff0cd"><circle cx="60" cy="53" r="3.600"/><circle cx="76" cy="69" r="3.600"/><circle cx="68" cy="61" r="3.600"/></g></g>',
  keepsake_globe: '<circle cx="50" cy="42" r="31" fill="#17324f"/><circle cx="50" cy="42" r="31" fill="#8ee9df" opacity=".16"/><path d="m30 62 13-26 13 26z" fill="#e2ac4a"/><path d="M58 62V34h4V28h3v6h4v28z" fill="#f7669a"/><path d="M22 60q28 10 56 0a31 31 0 0 1-56 0z" fill="#fff"/><g fill="#fff"><circle cx="34" cy="28" r="2"/><circle cx="52" cy="22" r="1.700"/><circle cx="70" cy="34" r="2"/><circle cx="46" cy="32" r="1.500"/><circle cx="27" cy="44" r="1.700"/><circle cx="62" cy="20" r="1.500"/></g><path d="M29 29a25 25 0 0 1 12-10" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/><path d="M27 70h46l5 17H22z" fill="#7a3a22"/><path d="M27 70h46l1.500 5h-49z" fill="#a85a32"/>',
  keepsake_flamingo: '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M60 24q-12-10-18 2-4 9 7 17 13 9 1 19-14 8-23-2 3-15 20-17M60 24l9 6-7 2M46 63l3 22M38 63l-1 12 9 4" stroke="#f7669a" stroke-width="11" opacity=".28"/><path d="M60 24q-12-10-18 2-4 9 7 17 13 9 1 19-14 8-23-2 3-15 20-17M60 24l9 6-7 2M46 63l3 22M38 63l-1 12 9 4" stroke="#ff8ab4" stroke-width="5"/><path d="M60 24q-12-10-18 2-4 9 7 17 13 9 1 19-14 8-23-2 3-15 20-17M60 24l9 6-7 2M46 63l3 22M38 63l-1 12 9 4" stroke="#fff0f4" stroke-width="1.800"/></g><rect x="26" y="86" width="46" height="6" rx="3" fill="#5b3c69"/>',
  keepsake_shark: '<path d="M12 58Q30 30 62 38q18 4 26 18-9 14-32 17-30 3-44-15z" fill="#5f8fae"/><path d="M20 63q30 14 62-2-8 11-28 13-22 1-34-11z" fill="#eef4f2"/><path d="M44 38 54 16q6 8 7 23z" fill="#4d7a98"/><path d="M16 58 4 42q-1 12 4 16-4 6-2 16z" fill="#4d7a98"/><path d="M50 66 42 84q13-3 18-16z" fill="#4d7a98"/><circle cx="72" cy="50" r="3.600" fill="#140a1a"/><circle cx="73.200" cy="48.800" r="1.200" fill="#fff"/><path d="M66 63q9 1 15-4" stroke="#140a1a" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M58 50v8M62.500 50v8" stroke="#4d7a98" stroke-width="1.800" stroke-linecap="round"/>',
};

export function prizeSvg(offer) {
  return `<svg class="arc-prize__svg" viewBox="0 0 100 100" aria-hidden="true">${PRIZES[offer.id]}</svg>`;
}
