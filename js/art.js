// Symbol artwork, drawn as SVG in the glossy style of real pokies: metallic card letters, gold-framed picture
// tiles, gold coins, glowing orbs, cut gems, classic sevens, bars and fruit. Every machine gets its own sprite
// (built once when the machine opens) so frames and wilds pick up that machine's colours. Cells then just say
// <use href="#…">, which keeps spinning reels light. Picture symbols (animals, objects) sit on framed tiles.

const CARD = {
  A: ['#ffd0d6', '#ff3b55', '#8c0018'], K: ['#d4efff', '#2f9bff', '#0a3a8c'], Q: ['#f3d9ff', '#b45cff', '#4d0f8c'],
  J: ['#d6ffe0', '#22d65e', '#06622a'], 10: ['#ffe9c2', '#ff9a1f', '#8c3f00'], 9: ['#cffffb', '#18cfc4', '#05605c'],
};
const TILE = ['#c8102e', '#1556d6', '#7b2ff2', '#0e9f57', '#e07800', '#0b8f9a', '#c2187a'];
const ORB = {
  opal: ['#e9fbff', '#5ef0ff', '#7c5cff', '#2a0f6b'], lava: ['#fff1c2', '#ffb703', '#ff4d00', '#5c0a00'],
  mini: ['#e6ffe4', '#4be36a', '#14892d', '#063d12'], minor: ['#e0f4ff', '#38b6ff', '#0b5fb3', '#062a5c'],
  major: ['#fff7cc', '#ffd23f', '#d98a00', '#5c3600'], maxi: ['#ffe6d1', '#ff9248', '#d14600', '#5a1a00'],
  grand: ['#ffe0ea', '#ff4f7f', '#c4002f', '#55000f'], boost: ['#fff3d6', '#ffcc33', '#ff6a00', '#8a0d0d'],
};
// Picture symbols that are drawn in full instead of shown on a tile
const DRAWN = { '🍒': 'cherry', '🔔': 'bell', '🍉': 'melon', '🍇': 'grapes', '🍊': 'orange', '🍋': 'lemon', '⭐': 'star', '🪙': 'coin', '💎': 'emerald' };
export const drawnKey = (s) => DRAWN[s?.e];

const r1 = (x) => Math.round(x * 10) / 10;
function star(cx, cy, R, r, n = 5) {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2, rad = i % 2 ? r : R;
    p.push(`${r1(cx + rad * Math.cos(a))},${r1(cy + rad * Math.sin(a))}`);
  }
  return p.join(' ');
}

export function buildSprite(m) {
  const d = m.def, t = d.theme, P = `a-${d.id}`;
  const defs = [], syms = [];
  const lg = (id, stops, x2 = 0, y2 = 1) => defs.push(`<linearGradient id="${P}-g-${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('')}</linearGradient>`);
  const rg = (id, stops, cx = 0.38, cy = 0.32, r = 0.75) => defs.push(`<radialGradient id="${P}-g-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('')}</radialGradient>`);
  const sym = (id, body) => syms.push(`<symbol id="${P}-${id}" viewBox="0 0 100 100">${body}</symbol>`);
  const u = (id) => `url(#${P}-g-${id})`; // gradients get their own prefix so they never clash with symbol ids

  // shared materials
  defs.push(`<filter id="${P}-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-color="#000" flood-opacity=".65"/></filter>`);
  defs.push(`<filter id="${P}-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
  lg('gold', [[0, '#fff8d0'], [0.3, '#ffd84a'], [0.62, '#e39b00'], [0.8, '#ffcf3a'], [1, '#8a5200']]);
  lg('goldtx', [[0, '#fffbe6'], [0.45, '#ffd23f'], [1, '#c77700']]);
  lg('silver', [[0, '#ffffff'], [0.35, '#d5dde6'], [0.65, '#8996a6'], [0.82, '#e8eef4'], [1, '#5a6573']]);
  lg('panel', [[0, t.bg2], [1, t.bg1]]);
  lg('ribbon', [[0, '#ff4757'], [0.5, '#c8102e'], [1, '#6b0010']]);
  rg('vig', [[0.55, '#000', 0], [1, '#000', 0.55]], 0.5, 0.45, 0.7);
  rg('spec', [[0, '#fff', 0.95], [0.6, '#fff', 0.15], [1, '#fff', 0]], 0.5, 0.5, 0.5);

  // card letters
  for (const [k, [hi, mid, lo]] of Object.entries(CARD)) {
    lg(`c${k}`, [[0, '#ffffff'], [0.16, hi], [0.52, mid], [1, lo]]);
    const fs = k === '10' ? 74 : 94, ls = k === '10' ? -7 : 0;
    const txt = (extra) => `<text x="50" y="${k === '10' ? 77 : 84}" font-size="${fs}" letter-spacing="${ls}" ${extra}>${k}</text>`;
    sym(`c${k}`, `<g font-family="Georgia,'Times New Roman',serif" font-weight="900" text-anchor="middle">
      ${txt(`fill="#000" opacity=".5" transform="translate(1.5 4)"`)}
      ${txt(`fill="${u(`c${k}`)}" stroke="#1d0d02" stroke-width="7" paint-order="stroke" stroke-linejoin="round"`)}
      ${txt(`fill="none" stroke="#fff1bf" stroke-width="1.4" opacity=".85"`)}</g>`);
  }

  // picture tiles: a coloured panel in a gold (top symbols) or silver frame
  TILE.forEach((c, i) => {
    rg(`t${i}`, [[0, c], [0.55, c], [1, '#000']], 0.5, 0.38, 0.85);
    sym(`tile${i}`, `<rect x="5" y="5" width="90" height="90" rx="20" fill="${u(`t${i}`)}"/>
      <rect x="5" y="5" width="90" height="90" rx="20" fill="${u('vig')}"/>
      <rect x="7" y="7" width="86" height="86" rx="18.5" fill="none" stroke="${u(i < 2 ? 'gold' : 'silver')}" stroke-width="4.5"/>
      <rect x="11.5" y="11.5" width="77" height="77" rx="14" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/>`);
  });

  // wild: gold plaque, machine-coloured window, red ribbon
  sym('wild', `<g filter="url(#${P}-sh)"><rect x="4" y="4" width="92" height="92" rx="17" fill="${u('gold')}"/>
    <rect x="9.5" y="9.5" width="81" height="57" rx="11" fill="${u('panel')}" stroke="#5c3300" stroke-width="1.5"/>
    <rect x="9.5" y="9.5" width="81" height="57" rx="11" fill="${u('vig')}"/>
    <rect x="6" y="66" width="88" height="26" rx="9" fill="${u('ribbon')}" stroke="#ffe08a" stroke-width="1.6"/></g>
    <text x="50" y="86.5" font-size="21" font-weight="900" text-anchor="middle" letter-spacing="2" fill="${u('goldtx')}" stroke="#3a1300" stroke-width="3.2" paint-order="stroke">${(Object.values(d.symbols).find((s) => s.kind === 'wild' && !s.gem)?.t) || 'WILD'}</text>`);

  // cut-gem wilds for the Vegas machines
  const gemCols = { sapphire: ['#dff0ff', '#3c8dff', '#0b2a8f'], ruby: ['#ffe0e6', '#ff2a55', '#7a0018'], star: ['#e6fdff', '#05d9e8', '#5a00e0'] };
  for (const s of Object.values(d.symbols)) {
    if (!s.gem) continue;
    const [hi, mid, lo] = gemCols[s.gem] || gemCols.star;
    lg(`gm-${s.gem}`, [[0, hi], [0.45, mid], [1, lo]], 1, 1);
    sym(`gem-${s.gem}`, `<g filter="url(#${P}-sh)" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round">
      <polygon points="27,16 73,16 93,38 50,95 7,38" fill="${u(`gm-${s.gem}`)}"/>
      <polygon points="27,16 73,16 64,38 36,38" fill="${hi}" fill-opacity=".55"/>
      <polygon points="7,38 36,38 50,95" fill="${lo}" fill-opacity=".45"/>
      <polygon points="93,38 64,38 50,95" fill="${mid}" fill-opacity=".35"/>
      <polygon points="27,16 36,38 7,38" fill="#fff" fill-opacity=".35"/></g>
      <text x="50" y="62" font-size="27" font-weight="900" text-anchor="middle" fill="#fff" stroke="#000" stroke-opacity=".7" stroke-width="4" paint-order="stroke">${s.t}</text>`);
  }

  // orbs and jackpot spheres
  const sphere = (id, [a, b, c, e]) => {
    rg(`o-${id}`, [[0, a], [0.18, b], [0.55, c], [1, e]], 0.36, 0.3, 0.78);
    sym(`orb-${id}`, `<circle cx="50" cy="52" r="43" fill="#000" opacity=".35"/><circle cx="50" cy="50" r="43" fill="${u(`o-${id}`)}"/>
      <ellipse cx="38" cy="29" rx="17" ry="10" fill="${u('spec')}" transform="rotate(-25 38 29)"/>
      <path d="M17 66 A37 37 0 0 0 83 66" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.5" stroke-linecap="round"/>
      ${id === 'opal' ? `<circle cx="62" cy="60" r="14" fill="#ff7ad9" opacity=".35"/><circle cx="36" cy="62" r="11" fill="#7dffb0" opacity=".3"/><circle cx="64" cy="34" r="9" fill="#fff36b" opacity=".28"/>` : ''}
      ${id === 'lava' ? `<path d="M22 46 l12 6 l6 -9 l14 10 l9 -6 l14 8 M30 70 l10 -6 l12 8 l10 -5" fill="none" stroke="#5c0a00" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"/>` : ''}`);
  };
  for (const [k, v] of Object.entries(ORB)) sphere(k, v);
  // gold coin
  rg('coinface', [[0, '#fffbe0'], [0.35, '#ffe066'], [0.8, '#f0a800'], [1, '#a86b00']], 0.38, 0.32, 0.8);
  const coin = `<circle cx="50" cy="53" r="44" fill="#000" opacity=".35"/><circle cx="50" cy="50" r="44" fill="${u('gold')}"/>
    <circle cx="50" cy="50" r="41.5" fill="none" stroke="#9a5d00" stroke-width="4" stroke-dasharray="2.2 2.4"/>
    <circle cx="50" cy="50" r="35" fill="${u('coinface')}" stroke="#fff4c2" stroke-width="2"/>
    <polygon points="${star(50, 51, 22, 9)}" fill="#c98600" opacity=".22"/>
    <ellipse cx="38" cy="30" rx="15" ry="8" fill="${u('spec')}" opacity=".8" transform="rotate(-25 38 30)"/>`;
  sym('orb-coin', coin);
  sym('orb-gold', coin);
  sym('coin', coin);
  // prize plaque (Rampage prizes)
  sym('orb-prize', `<g filter="url(#${P}-sh)"><rect x="7" y="18" width="86" height="64" rx="14" fill="${u('gold')}"/>
    <rect x="13" y="24" width="74" height="52" rx="9" fill="${u('coinface')}" stroke="#fff4c2" stroke-width="1.5"/></g>`);

  // bonus, scatter and collector medallions
  rg('acc', [[0, '#fff'], [0.25, t.accent], [1, t.bg1]], 0.4, 0.35, 0.8);
  sym('scatter', `<polygon points="${star(50, 50, 48, 30, 12)}" fill="${u('gold')}" opacity=".95"/>
    <circle cx="50" cy="50" r="33" fill="${u('acc')}" stroke="${u('gold')}" stroke-width="3.5"/>
    <circle cx="50" cy="50" r="33" fill="${u('vig')}"/>`);
  sym('bonus', `<circle cx="50" cy="50" r="45" fill="${t.accent}" opacity=".35" filter="url(#${P}-glow)"/>
    <circle cx="50" cy="50" r="41" fill="${u('acc')}" stroke="${u('gold')}" stroke-width="4"/><circle cx="50" cy="50" r="41" fill="${u('vig')}"/>`);
  rg('vortex', [[0, '#c9fff0'], [0.3, '#19a7a0'], [0.75, '#3b0a6b'], [1, '#12002a']], 0.5, 0.5, 0.6);
  sym('collector', `<circle cx="50" cy="50" r="45" fill="${u('vortex')}" stroke="${u('gold')}" stroke-width="4"/>
    <path d="M50 50 m-30 0 a30 30 0 0 1 52 -14 M50 50 m30 0 a30 30 0 0 1 -52 14" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>`);

  // classic sevens and bars
  const sevens = { red: ['#ffd0d4', '#ff1f3a', '#7a0010'], blue: ['#d6e6ff', '#2a6bff', '#0a1f7a'], gold: ['#fff7cc', '#ffbf1a', '#8a4b00'] };
  for (const [k, [hi, mid, lo]] of Object.entries(sevens)) {
    lg(`s7${k}`, [[0, hi], [0.4, mid], [1, lo]]);
    sym(`seven-${k}`, `<g font-family="Georgia,'Times New Roman',serif" font-weight="900" font-style="italic" text-anchor="middle" font-size="98">
      <text x="52" y="88" fill="#000" opacity=".45" transform="translate(2 4)">7</text>
      <text x="52" y="88" fill="${u(`s7${k}`)}" stroke="#fff" stroke-width="9" paint-order="stroke" stroke-linejoin="round">7</text>
      <text x="52" y="88" fill="none" stroke="#1a0000" stroke-width="2.2">7</text></g>`);
  }
  lg('bar', [[0, '#3a3a3a'], [0.5, '#111'], [1, '#000']]);
  for (const n of [1, 2, 3]) {
    const h = n === 1 ? 34 : n === 2 ? 26 : 22, gap = 4, tot = n * h + (n - 1) * gap, y0 = 50 - tot / 2;
    let g = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + i * (h + gap);
      g += `<rect x="8" y="${y}" width="84" height="${h}" rx="6" fill="${u('bar')}" stroke="${u('gold')}" stroke-width="3"/>
        <text x="50" y="${y + h * 0.74}" font-size="${h * 0.72}" font-weight="900" text-anchor="middle" letter-spacing="3" fill="#fff">BAR</text>`;
    }
    sym(`bar${n}`, `<g filter="url(#${P}-sh)">${g}</g>`);
  }
  // SPIN trigger
  lg('neon', [[0, '#ff6b9a'], [0.5, '#ff1f6b'], [1, '#8a0035']]);
  sym('spin', `<rect x="6" y="28" width="88" height="44" rx="22" fill="#ff2a6d" opacity=".45" filter="url(#${P}-glow)"/>
    <rect x="6" y="28" width="88" height="44" rx="22" fill="${u('neon')}" stroke="#fff" stroke-width="3"/>
    <text x="50" y="59" font-size="25" font-weight="900" text-anchor="middle" letter-spacing="3" fill="#fff">SPIN</text>`);

  // fruit and drawn pictures
  rg('cherry', [[0, '#ffd6dc'], [0.25, '#ff2a3d'], [1, '#5c0010']], 0.35, 0.3, 0.8);
  lg('leaf', [[0, '#9dff7a'], [1, '#1d7a1a']], 1, 1);
  sym('cherry', `<g filter="url(#${P}-sh)"><path d="M36 62 Q42 30 62 14 M64 68 Q60 36 62 14" fill="none" stroke="#3d6b12" stroke-width="4" stroke-linecap="round"/>
    <path d="M62 15 Q80 6 90 20 Q74 28 62 15Z" fill="${u('leaf')}"/>
    <circle cx="33" cy="70" r="20" fill="${u('cherry')}"/><circle cx="66" cy="74" r="20" fill="${u('cherry')}"/>
    <ellipse cx="26" cy="63" rx="6" ry="4" fill="#fff" opacity=".7"/><ellipse cx="59" cy="67" rx="6" ry="4" fill="#fff" opacity=".7"/></g>`);
  sym('bell', `<g filter="url(#${P}-sh)"><circle cx="50" cy="12" r="6" fill="${u('gold')}"/>
    <path d="M50 14 C28 14 26 40 24 58 C22 70 14 74 12 80 L88 80 C86 74 78 70 76 58 C74 40 72 14 50 14Z" fill="${u('gold')}" stroke="#8a5200" stroke-width="2"/>
    <rect x="10" y="78" width="80" height="9" rx="4.5" fill="#d48a00" stroke="#8a5200" stroke-width="1.5"/>
    <circle cx="50" cy="91" r="7" fill="${u('gold')}" stroke="#8a5200" stroke-width="1.5"/>
    <path d="M38 24 C32 34 32 50 30 62" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></g>`);
  sym('melon', `<g filter="url(#${P}-sh)"><path d="M6 40 A44 44 0 0 0 94 40 Z" fill="#1f8a2e"/><path d="M11 40 A39 39 0 0 0 89 40 Z" fill="#f4ffe6"/>
    <path d="M15 40 A35 35 0 0 0 85 40 Z" fill="#ff3d4f"/>
    ${[[30, 52], [44, 60], [58, 60], [70, 50], [50, 48], [38, 46], [62, 47]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="3.8" fill="#1a0a0a"/>`).join('')}
    <path d="M20 44 Q30 62 48 68" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/></g>`);
  rg('grape', [[0, '#f0d0ff'], [0.3, '#9b3dff'], [1, '#2a0057']], 0.35, 0.3, 0.8);
  sym('grapes', `<g filter="url(#${P}-sh)"><path d="M50 18 L52 6" stroke="#5a3a12" stroke-width="4" stroke-linecap="round"/><path d="M52 12 Q72 2 84 14 Q66 22 52 12Z" fill="${u('leaf')}"/>
    ${[[38, 28], [62, 28], [50, 30], [30, 44], [50, 46], [70, 44], [40, 62], [60, 62], [50, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${u('grape')}"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" opacity=".6"/>`).join('')}</g>`);
  rg('orange', [[0, '#fff0c9'], [0.3, '#ffa424'], [1, '#b34700']], 0.35, 0.3, 0.8);
  sym('orange', `<g filter="url(#${P}-sh)"><circle cx="50" cy="56" r="38" fill="${u('orange')}"/>
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${r1(50 + 26 * Math.cos(i * 2.4))}" cy="${r1(56 + 26 * Math.sin(i * 2.4))}" r="1.3" fill="#a84300" opacity=".45"/>`).join('')}
    <path d="M50 20 Q66 4 84 14 Q66 26 50 20Z" fill="${u('leaf')}"/><ellipse cx="36" cy="40" rx="10" ry="6" fill="#fff" opacity=".55" transform="rotate(-30 36 40)"/></g>`);
  rg('lemon', [[0, '#fffde0'], [0.35, '#ffe733'], [1, '#b39a00']], 0.35, 0.3, 0.8);
  sym('lemon', `<g filter="url(#${P}-sh)"><path d="M8 52 Q14 46 22 40 Q50 14 78 40 Q86 46 92 52 Q86 58 78 64 Q50 90 22 64 Q14 58 8 52Z" fill="${u('lemon')}" stroke="#b39a00" stroke-width="1.5"/>
    <ellipse cx="38" cy="40" rx="13" ry="6" fill="#fff" opacity=".6" transform="rotate(-18 38 40)"/></g>`);
  sym('star', `<polygon points="${star(50, 53, 46, 20)}" fill="#ffd23f" opacity=".45" filter="url(#${P}-glow)"/>
    <polygon points="${star(50, 53, 44, 19)}" fill="${u('gold')}" stroke="#8a5200" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="${star(50, 53, 30, 13)}" fill="#fff" opacity=".22"/>`);
  lg('emer', [[0, '#d9ffe9'], [0.45, '#18c96b'], [1, '#04502a']], 1, 1);
  sym('emerald', `<g filter="url(#${P}-sh)" stroke="#e9fff2" stroke-opacity=".6" stroke-width="1.3" stroke-linejoin="round">
    <polygon points="30,8 70,8 92,30 92,70 70,92 30,92 8,70 8,30" fill="${u('emer')}"/>
    <polygon points="36,22 64,22 78,36 78,64 64,78 36,78 22,64 22,36" fill="#2ee88a" fill-opacity=".55"/>
    <polygon points="30,8 36,22 22,36 8,30" fill="#fff" fill-opacity=".35"/><polygon points="70,92 64,78 78,64 92,70" fill="#000" fill-opacity=".25"/></g>`);

  return `<svg class="sprite" width="0" height="0" aria-hidden="true"><defs>${defs.join('')}</defs>${syms.join('')}</svg>`;
}

// Which tile colour each picture symbol gets: in paytable order, so the top symbol is red with a gold frame.
export function tileIndex(m, id) {
  m.tileOrder ??= m.ids.filter((k) => { const s = m.sym[k]; return s.e && !s.kind && !s.card && !DRAWN[s.e]; });
  return Math.max(0, m.tileOrder.indexOf(id)) % TILE.length;
}
