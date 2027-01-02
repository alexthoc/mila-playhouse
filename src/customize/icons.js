// The little pictures on the panel buttons (SVG strings), for clothes and hairstyles.
import { SKIN } from '../girl/girl.js';

const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];
// pajama print: a few crescent moons and stars
function moonsSvg(spots, c, c2) {
  return spots.map(([x, y], i) => (i % 2
    ? `<polygon points="${x},${y - 5} ${x + 1.8},${y - 1.5} ${x + 5},${y} ${x + 1.8},${y + 1.5} ${x},${y + 5} ${x - 1.8},${y + 1.5} ${x - 5},${y} ${x - 1.8},${y - 1.5}" fill="#fff"/>`
    : `<circle cx="${x}" cy="${y}" r="6" fill="${c2}"/><circle cx="${x + 3}" cy="${y - 2.2}" r="5" fill="${c}"/>`)).join('');
}
function daisySvg(x, y, r, petal) {
  const petals = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (k / 6) * Math.PI * 2;
    return `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="${(r * 0.75).toFixed(1)}" fill="${petal}"/>`;
  }).join('');
  return petals + `<circle cx="${x}" cy="${y}" r="${(r * 0.7).toFixed(1)}" fill="#ffd23f"/>`;
}

export function svgFor(kind, item) {
  const c = item ? item.color : '#ffffff';
  const c2 = item && item.color2 ? item.color2 : '#ffffff';
  const stroke = 'rgba(60,30,80,0.18)';
  if (item && item.rumi) return rumiSvg('#ffc928', '#ffffff');
  if (kind === 'shirt') {
    let deco = '';
    if (item && item.pattern === 'heart') deco = `<path d="M50 44 C50 38 41 36 41 43 C41 49 50 54 50 58 C50 54 59 49 59 43 C59 36 50 38 50 44Z" fill="${c2}"/>`;
    if (item && item.pattern === 'star') deco = `<polygon points="50,36 54,46 65,46 56,53 59,64 50,57 41,64 44,53 35,46 46,46" fill="${c2}"/>`;
    if (item && item.pattern === 'stripes') deco = [40, 54, 68, 82].map((y) => `<rect x="30" y="${y}" width="40" height="6" fill="${c2}"/>`).join('');
    if (item && item.pattern === 'rainbow') deco = RAINBOW.map((rc, i) => `<rect x="30" y="${34 + i * 9}" width="40" height="9" fill="${rc}"/>`).join('');
    if (item && item.pattern === 'elf') deco = `<path d="M42 10 Q50 20 58 10 L62 12 L56 26 L50 20 L44 26 L38 12 Z" fill="${c2}"/><circle cx="50" cy="38" r="3.5" fill="#ffd23f"/><circle cx="50" cy="50" r="3.5" fill="#ffd23f"/><rect x="30" y="66" width="40" height="10" fill="#2f2f3a"/><rect x="43" y="63" width="14" height="16" rx="2" fill="#ffd23f"/><rect x="47" y="67" width="6" height="8" fill="#2f2f3a"/>`;
    if (item && item.pattern === 'moons') deco = `<path d="M42 10 Q50 20 58 10" stroke="#fff" stroke-width="5" fill="none"/><rect x="48" y="18" width="4" height="72" fill="#fff"/>` + [40, 58, 76].map((y) => `<circle cx="50" cy="${y}" r="3.2" fill="#ffd1e4"/>`).join('') + moonsSvg([[38, 40], [62, 48], [38, 64], [62, 72], [38, 84], [64, 86]], c, c2);
    if (item && item.pattern === 'sparkle') deco = `<polygon points="50,38 55,49 67,50 58,58 61,70 50,64 39,70 42,58 33,50 45,49" fill="${c2}"/><rect x="30" y="80" width="40" height="10" fill="${c2}"/>` + [[38, 32], [63, 34], [36, 72], [64, 70], [50, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff3b0"/>`).join('');
    if (item && item.pattern === 'jacket') deco = `<path d="M42 10 Q50 20 58 10 L60 12 L60 90 L40 90 L40 12 Z" fill="${c2}"/><path d="M40 12 L48 12 L40 36 Z M60 12 L52 12 L60 36 Z" fill="${c}" stroke="${stroke}" stroke-width="1.5"/><path d="M40 12 V90 M60 12 V90" stroke="rgba(0,0,0,0.2)" stroke-width="2"/><rect x="30" y="84" width="10" height="6" fill="#e5a800"/><rect x="60" y="84" width="10" height="6" fill="#e5a800"/><path d="M31 60 H38 M62 60 H69" stroke="rgba(0,0,0,0.2)" stroke-width="2"/>`;
    if (item && item.pattern === 'flower') deco = daisySvg(50, 52, 9, c2) + daisySvg(37, 76, 5, c2) + daisySvg(63, 80, 5, c2);
    return `<svg viewBox="0 0 100 100"><path d="M34 14 L42 10 Q50 20 58 10 L66 14 L88 32 L76 46 L70 40 L70 90 L30 90 L30 40 L24 46 L12 32 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>${deco}</svg>`;
  }
  if (kind === 'pants') {
    const st = item ? item.style : 'long';
    if (st === 'skirt') return `<svg viewBox="0 0 100 100"><path d="M30 26 H70 L92 66 Q50 76 8 66 Z" fill="${c2}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M30 26 H70 L86 56 Q50 66 14 56 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="29" y="20" width="42" height="9" rx="4" fill="${c}" stroke="${stroke}" stroke-width="2"/></svg>`;
    const candy = item && item.pattern === 'candy' ? [14, 30, 46, 62, 78].map((y) => `<rect x="30" y="${y}" width="40" height="7" fill="${c2}"/>`).join('') : '';
    const stars = item && item.pattern === 'stars' ? [[40, 30], [60, 44], [38, 62], [62, 76], [40, 84]].map(([x, y]) => `<polygon points="${x},${y - 5} ${x + 1.8},${y - 1.5} ${x + 5},${y} ${x + 1.8},${y + 1.5} ${x},${y + 5} ${x - 1.8},${y + 1.5} ${x - 5},${y} ${x - 1.8},${y - 1.5}" fill="${c2}"/>`).join('') : '';
    const hearts = item && item.pattern === 'hearts' ? [[41, 24], [59, 40], [40, 56], [60, 72], [40, 82]].map(([x, y]) => `<path d="M${x} ${y} c0 -4 -6 -5 -6 -1 c0 3 6 6 6 8 c0 -2 6 -5 6 -8 c0 -4 -6 -3 -6 1z" fill="${c2}"/>`).join('') : '';
    if (st === 'shorts' && item && item.pattern === 'frayed') return `<svg viewBox="0 0 100 100"><path d="M24 22 H76 L84 62 H58 L50 42 L42 62 H16 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="24" y="22" width="52" height="7" fill="#2b2226"/><rect x="46" y="22" width="8" height="7" fill="#d9dde6"/><path d="M28 46 h8 M30 50 h6 M64 44 h8 M62 48 h8" stroke="${c2}" stroke-width="2"/>${[18, 22, 26, 30, 34, 38, 62, 66, 70, 74, 78, 82].map((x) => `<rect x="${x - 1}" y="61" width="2" height="${x % 8 ? 6 : 9}" fill="${c2}"/>`).join('')}</svg>`;
    if (st === 'shorts') return `<svg viewBox="0 0 100 100"><path d="M24 22 H76 L84 66 H58 L50 44 L42 66 H16 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="24" y="22" width="52" height="7" fill="rgba(0,0,0,0.12)"/></svg>`;
    if (st === 'slim') return `<svg viewBox="0 0 100 100"><path d="M32 8 H68 L68 92 H54 L50 36 L46 92 H32 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="32" y="8" width="36" height="6" fill="rgba(0,0,0,0.12)"/>${stars}${hearts}${candy ? `<clipPath id="candyclip"><path d="M32 8 H68 L68 92 H54 L50 36 L46 92 H32 Z"/></clipPath><g clip-path="url(#candyclip)">${candy}</g>` : ''}</svg>`;
    if (item && item.pattern === 'moons') return `<svg viewBox="0 0 100 100"><path d="M27 8 H73 L78 92 H56 L50 38 L44 92 H22 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="27" y="8" width="46" height="7" fill="#fff"/>${moonsSvg([[36, 26], [62, 30], [33, 48], [66, 52], [31, 72], [68, 76], [32, 86]], c, c2)}</svg>`;
    return `<svg viewBox="0 0 100 100"><path d="M27 8 H73 L78 92 H56 L50 38 L44 92 H22 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="27" y="8" width="46" height="7" fill="rgba(0,0,0,0.12)"/><path d="M40 15 v14 M60 15 v14" stroke="rgba(255,255,255,0.5)" stroke-width="2" stroke-dasharray="3 3"/></svg>`;
  }
  if (kind === 'dress') {
    let deco = '';
    const st = item ? item.style : 'gown';
    if (st === 'dots') deco = [[38, 60], [52, 70], [64, 58], [44, 80], [60, 82], [30, 80], [72, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${c2}"/>`).join('');
    if (st === 'gown') deco = `<rect x="36" y="38" width="28" height="5" rx="2" fill="#ffd23f"/>` + [[40, 60], [58, 66], [48, 78], [30, 84], [68, 84]].map(([x, y]) => `<polygon points="${x},${y - 4} ${x + 1.5},${y - 1} ${x + 4},${y} ${x + 1.5},${y + 1} ${x},${y + 4} ${x - 1.5},${y + 1} ${x - 4},${y} ${x - 1.5},${y - 1}" fill="#fff"/>`).join('');
    if (st === 'rainbow') deco = `<clipPath id="rbclip"><path d="M36 38 Q28 46 14 88 H86 Q72 46 64 38 Z"/></clipPath><g clip-path="url(#rbclip)">${RAINBOW.map((rc, i) => `<rect x="0" y="${38 + i * 9}" width="100" height="10" fill="${rc}"/>`).join('')}</g>`;
    if (st === 'elf') deco = `<rect x="36" y="36" width="28" height="6" fill="#2f2f3a"/><rect x="45" y="34" width="10" height="10" rx="2" fill="#ffd23f"/><path d="M12 84 Q50 94 88 84 L88 92 Q50 100 12 92 Z" fill="${c2}"/>`;
    if (st === 'nightie') deco = moonsSvg([[44, 50], [58, 60], [38, 72], [62, 78], [50, 84], [28, 84], [72, 66]], c, c2) + `<path d="M14 86 Q50 96 86 86" stroke="#fff" stroke-width="5" fill="none"/>`;
    if (st === 'gingham') deco = `<clipPath id="ghclip"><path d="M38 8 L44 8 Q50 16 56 8 L62 8 L64 38 Q72 46 86 88 H14 Q28 46 36 38 Z"/></clipPath><g clip-path="url(#ghclip)"><rect x="0" y="0" width="100" height="100" fill="${c2}"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<rect x="${k * 10 + 10}" y="0" width="5" height="100" fill="${c}" opacity="0.5"/><rect x="0" y="${k * 10 + 2}" width="100" height="5" fill="${c}" opacity="0.5"/>`).join('')}</g><path d="M40 9 Q50 22 60 9" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    if (st === 'popstar') deco = `<clipPath id="psclip"><path d="M36 38 Q26 48 10 84 H90 Q74 48 64 38 Z"/></clipPath><g clip-path="url(#psclip)"><rect x="0" y="38" width="100" height="50" fill="#ff6fb5" opacity="0.55"/>${[[30, 70], [44, 60], [58, 66], [70, 76], [50, 78], [22, 80], [78, 82], [40, 50], [60, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c2}"/>`).join('')}</g><rect x="35" y="35" width="30" height="5" rx="2" fill="${c2}"/><polygon points="50,31 52,36 57,36 53,39 55,44 50,41 45,44 47,39 43,36 48,36" fill="${c2}"/><path d="M10 84 H90" stroke="${c2}" stroke-width="4"/>`;
    if (st === 'ice') {
      // ice princess: see-through cape behind a long slim icy gown with snowflakes
      const flake = (x, y, r) => `<g stroke="#fff" stroke-width="1.6" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M${x} ${y - r} V${y + r}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`;
      return `<svg viewBox="0 0 100 100"><path d="M36 10 Q20 50 8 96 H92 Q80 50 64 10 Z" fill="#c8ecff" opacity="0.7" stroke="${stroke}" stroke-width="1.5"/>${flake(16, 84, 4)}${flake(84, 80, 4)}${flake(22, 60, 3)}<path d="M38 8 L44 8 Q50 16 56 8 L62 8 L63 38 Q68 60 80 94 H20 Q32 60 37 38 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M38 8 L44 8 Q50 16 56 8 L62 8 L63 38 H37 Z" fill="#a8e2ff"/><rect x="36" y="37" width="28" height="4" rx="2" fill="${c2}"/>${flake(46, 58, 5)}${flake(58, 74, 6)}${flake(40, 84, 4)}${flake(54, 26, 4)}</svg>`;
    }
    if (st === 'ballet') return `<svg viewBox="0 0 100 100"><path d="M37 46 H63 L88 80 Q82 86 76 81 Q70 88 63 82 Q56 90 50 83 Q44 90 37 82 Q30 88 24 81 Q18 86 12 80 Z" fill="${c2}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M37 44 H63 L96 66 Q90 73 82 69 Q75 76 67 71 Q58 78 50 72 Q42 78 33 71 Q25 76 18 69 Q10 73 4 66 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M38 8 L42 8 L43 18 Q50 24 57 18 L58 8 L62 8 L64 45 H36 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M50 45 Q38 36 37 45 Q38 54 50 45 Q62 36 63 45 Q62 54 50 45Z" fill="#ff74a6"/><circle cx="50" cy="45" r="3" fill="#fff"/></svg>`;
    if (st === 'tiered') deco = `<path d="M22 70 Q30 64 38 70 Q46 64 54 70 Q62 64 70 70 Q78 64 82 70 L90 92 H10 Z" fill="${c2}"/>`;
    const hem = st === 'gown' ? 'H8' : st === 'popstar' ? 'H10' : 'H14';
    const bottom = st === 'gown' ? '94' : st === 'popstar' ? '84' : '88';
    return `<svg viewBox="0 0 100 100"><path d="M38 8 L44 8 Q50 16 56 8 L62 8 L64 38 Q72 46 ${st === 'gown' ? 92 : st === 'popstar' ? 90 : 86} ${bottom} ${hem} Q28 46 36 38 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>${deco}</svg>`;
  }
  if (kind === 'tights') return `<svg viewBox="0 0 100 100"><path d="M33 8 H67 Q72 24 68 44 Q67 60 64 78 Q74 86 74 91 Q72 95 62 94 Q54 93 55 84 Q56 60 50 34 Q44 60 45 84 Q46 93 38 94 Q28 95 26 91 Q26 86 36 78 Q33 60 32 44 Q28 24 33 8 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="31" y="5" width="38" height="7" rx="3.5" fill="#ff8fbd"/><path d="M38 22 L39 52 M62 22 L61 52" stroke="rgba(255,255,255,0.6)" stroke-width="3" stroke-linecap="round"/></svg>`;
  // shoes
  const st = item ? item.style : 'sneaker';
  if (st === 'barefoot') return `<svg viewBox="0 0 100 100"><path d="M18 70 Q16 52 34 52 Q58 54 80 60 Q92 64 90 74 Q88 80 20 80 Q16 78 18 70Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>${[[84, 58, 5], [74, 53, 4.2], [65, 50, 3.8], [57, 48, 3.4], [50, 47, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`).join('')}</svg>`;
  if (st === 'elf') return `<svg viewBox="0 0 100 100"><path d="M14 74 Q14 52 34 52 Q54 56 70 58 Q84 58 88 44 Q96 46 92 60 Q86 76 64 78 H14 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="46" width="26" height="10" rx="5" fill="#fff" stroke="${stroke}" stroke-width="2"/><circle cx="88" cy="40" r="6" fill="#ffd23f" stroke="${stroke}" stroke-width="2"/></svg>`;
  if (st === 'school') return `<svg viewBox="0 0 100 100"><rect x="22" y="22" width="26" height="34" rx="6" fill="#fff" stroke="${stroke}" stroke-width="2"/><path d="M14 70 Q16 52 34 54 Q56 60 80 58 Q92 62 90 72 H14 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="24" y="52" width="30" height="7" rx="3" fill="${c}" stroke="#555" stroke-width="1.5"/><rect x="48" y="51" width="8" height="9" rx="1.5" fill="#d9dde6"/><rect x="12" y="72" width="80" height="6" rx="2" fill="#3a2a22"/><path d="M60 60 Q72 58 82 60" stroke="rgba(255,255,255,0.5)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  if (st === 'kneeboot') return `<svg viewBox="0 0 100 100"><path d="M34 6 H58 V60 Q82 62 86 74 V82 H34 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="32" y="4" width="28" height="7" rx="3" fill="${c}" stroke="rgba(255,255,255,0.35)" stroke-width="2"/><rect x="34" y="82" width="14" height="10" rx="2" fill="#111114"/><rect x="48" y="82" width="38" height="4" rx="2" fill="#111114"/><path d="M40 16 V54 M70 66 Q76 68 80 72" stroke="rgba(255,255,255,0.4)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  if (st === 'boot') return `<svg viewBox="0 0 100 100"><path d="M30 12 H60 V54 Q84 56 88 70 V80 H30 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="26" y="80" width="64" height="8" rx="3" fill="#5b4a3a"/><rect x="28" y="10" width="34" height="7" rx="3" fill="rgba(255,255,255,0.6)"/></svg>`;
  if (st === 'ballet') return `<svg viewBox="0 0 100 100"><path d="M22 64 L42 20 M46 64 L24 20" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M33 20 Q18 6 14 18 Q15 30 33 20 Q48 6 52 18 Q51 30 33 20Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M12 66 Q14 58 22 60 Q36 74 54 62 Q76 60 90 72 Q94 82 82 82 H24 Q12 80 12 66Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M64 68 Q74 67 82 73" stroke="rgba(255,255,255,0.6)" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  if (st === 'flat') return `<svg viewBox="0 0 100 100"><path d="M12 70 Q14 52 34 54 Q56 60 82 58 Q92 62 90 74 H12 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><path d="M34 56 Q48 40 62 58" stroke="${c}" stroke-width="5" fill="none"/><polygon points="72,58 76,54 80,58 76,62" fill="#fff"/><rect x="10" y="74" width="82" height="5" rx="2" fill="rgba(0,0,0,0.25)"/><g fill="#fff"><circle cx="30" cy="64" r="1.6"/><circle cx="46" cy="66" r="1.6"/><circle cx="60" cy="66" r="1.6"/></g></svg>`;
  return `<svg viewBox="0 0 100 100"><path d="M12 64 Q14 40 32 40 L48 46 Q62 52 80 54 Q92 56 92 68 L92 72 H12 Z" fill="${c}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="72" width="84" height="10" rx="4" fill="#ffffff" stroke="${stroke}" stroke-width="2"/><path d="M40 46 L50 56 M46 44 L56 54" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
}

/** The Rumi Jacket button: a girl with a long dark purple braid wearing the open jacket over a crop top. */
function rumiSvg(jacket, top) {
  const body = '<path d="M28 96 Q30 80 50 80 Q70 80 72 96 Z" fill="#ffb3d1"/>';
  const outfit = `<path d="M28 96 Q30 80 50 80 Q70 80 72 96 Z" fill="${jacket}"/><path d="M43 81 L57 81 L57 90 L43 90 Z" fill="${top}"/><rect x="43" y="90" width="14" height="6" fill="${SKIN}"/><path d="M43 81 L40 92 M57 81 L60 92" stroke="rgba(0,0,0,0.2)" stroke-width="1.5"/>`;
  return hairSvg('braid', '#3b2350', '#ffd23f').replace(body, outfit);
}

/** A ribbon bow on its own (the ribbon colour buttons). */
export function ribbonSvg(color) {
  const s = 'rgba(60,30,80,0.18)';
  // no ribbon: a faded bow crossed out
  if (!color) return ribbonSvg('#e4d8f0').replace('</svg>', '<circle cx="50" cy="55" r="38" fill="none" stroke="#b9a6d3" stroke-width="7"/><path d="M23 82 L77 28" stroke="#b9a6d3" stroke-width="7" stroke-linecap="round"/></svg>');
  return `<svg viewBox="0 0 100 100"><path d="M46 54 L34 86 L44 82 L50 92 L52 56 Z M54 54 L66 86 L56 82 L50 92 L48 56 Z" fill="${color}" stroke="${s}" stroke-width="2" stroke-linejoin="round"/><path d="M50 50 Q30 20 14 30 Q6 50 20 64 Q34 70 50 50 Z M50 50 Q70 20 86 30 Q94 50 80 64 Q66 70 50 50 Z" fill="${color}" stroke="${s}" stroke-width="2" stroke-linejoin="round"/><path d="M24 38 Q30 34 38 42 M76 38 Q70 34 62 42" stroke="rgba(255,255,255,0.55)" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="50" cy="50" r="10" fill="${color}" stroke="${s}" stroke-width="2"/></svg>`;
}

export function hairSvg(styleId, color, ribbon = '#ff74a6') {
  const skin = SKIN;
  const pink = ribbon;
  const bow = (x, y) => (!ribbon ? '' : `<g fill="${pink}"><ellipse cx="${x - 6}" cy="${y}" rx="7" ry="5"/><ellipse cx="${x + 6}" cy="${y}" rx="7" ry="5"/><circle cx="${x}" cy="${y}" r="3.5"/></g>`);
  let back = '';
  let extra = '';
  if (styleId === 'pigtails') {
    back = `<ellipse cx="17" cy="56" rx="11" ry="14" fill="${color}"/><ellipse cx="83" cy="56" rx="11" ry="14" fill="${color}"/><ellipse cx="14" cy="74" rx="7" ry="9" fill="${color}"/><ellipse cx="86" cy="74" rx="7" ry="9" fill="${color}"/>`;
    extra = bow(23, 42) + bow(77, 42);
  }
  if (styleId === 'ponytail') {
    back = `<path d="M66 24 Q92 22 92 46 Q94 66 84 84 Q80 70 80 56 Q78 40 66 34 Z" fill="${color}"/>`;
    extra = bow(76, 25);
  }
  if (styleId === 'short') back = `<path d="M20 52 Q20 20 50 20 Q80 20 80 52 L82 68 Q74 74 68 66 L32 66 Q26 74 18 68 Z" fill="${color}"/>`;
  if (styleId === 'long') back = `<path d="M22 50 Q22 18 50 18 Q78 18 78 50 L86 94 Q74 98 66 90 L34 90 Q26 98 14 94 Z" fill="${color}"/>`;
  if (styleId === 'short' || styleId === 'long') extra = bow(68, 30);
  if (styleId === 'braid') {
    // hair pulled back, with the long braid brought over her shoulder so you can see it
    back = `<path d="M24 50 Q24 20 50 20 Q76 20 76 50 L74 60 L26 60 Z" fill="${color}"/>`;
    const plaits = [0, 1, 2, 3, 4, 5, 6].map((k) => `<ellipse cx="${72 + (k % 2 ? 3 : -3) + k * 0.6}" cy="${62 + k * 5.2}" rx="${6.5 - k * 0.45}" ry="4.4" transform="rotate(${k % 2 ? 25 : -25} ${72 + (k % 2 ? 3 : -3) + k * 0.6} ${62 + k * 5.2})" fill="${color}" stroke="rgba(0,0,0,0.18)" stroke-width="1"/>`).join('');
    extra = plaits + (ribbon ? `<g fill="${pink}"><ellipse cx="70" cy="96" rx="5" ry="3.5"/><ellipse cx="80" cy="96" rx="5" ry="3.5"/><circle cx="75" cy="96" r="2.6"/></g>` : `<rect x="71" y="94" width="8" height="4" rx="2" fill="${color}" stroke="rgba(0,0,0,0.25)"/>`) + `<path d="M73 98 L71 100 M75 98 L75 100 M77 98 L79 100" stroke="${color}" stroke-width="2"/>`;
  }
  if (styleId === 'shortbraid') {
    // starts high on the side of her head, and stops at her shoulder
    back = `<path d="M24 50 Q24 20 50 20 Q76 20 76 50 L74 60 L26 60 Z" fill="${color}"/>`;
    const plaits = [0, 1, 2, 3, 4, 5].map((k) => {
      const x = 82 + (k % 2 ? 3.5 : -3.5), y = 37 + k * 6.4;
      return `<ellipse cx="${x}" cy="${y}" rx="${8 - k * 0.45}" ry="5.4" transform="rotate(${k % 2 ? -28 : 28} ${x} ${y})" fill="${color}" stroke="rgba(0,0,0,0.18)" stroke-width="1"/>`;
    }).join('');
    extra = `<path d="M78 76 L77 87 Q82 91 87 87 L86 76 Z" fill="${color}"/>${plaits}${bow(82, 76)}${bow(77, 29)}`;
  }
  if (styleId === 'bun') {
    back = `<circle cx="50" cy="16" r="13" fill="${color}"/><path d="M39 19 Q50 27 61 17 M40 11 Q51 19 59 9 M46 6 Q51 10 55 6" stroke="rgba(0,0,0,0.2)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    extra = bow(50, 28);
  }
  return `<svg viewBox="0 0 100 100">${back}
    <rect x="44" y="70" width="12" height="12" fill="${skin}"/>
    <path d="M28 96 Q30 80 50 80 Q70 80 72 96 Z" fill="#ffb3d1"/>
    <circle cx="50" cy="52" r="24" fill="${skin}"/>
    <path d="M25 50 Q24 24 50 24 Q76 24 75 50 Q68 38 58 40 Q52 33 45 40 Q34 37 25 50 Z" fill="${color}"/>
    <ellipse cx="41" cy="55" rx="3" ry="3.8" fill="#2a1a22"/><ellipse cx="59" cy="55" rx="3" ry="3.8" fill="#2a1a22"/>
    <circle cx="35" cy="62" r="4" fill="#ff8fae" opacity="0.6"/><circle cx="65" cy="62" r="4" fill="#ff8fae" opacity="0.6"/>
    <path d="M44 64 Q50 69 56 64" stroke="#c94a5e" stroke-width="2.5" fill="none" stroke-linecap="round"/>${extra}</svg>`;
}
