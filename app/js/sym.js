// How each symbol looks: SVG artwork from art.js (one sprite per machine), with values and emoji pictures on top.
import { fmtShort } from './store.js';
import { drawnKey, tileIndex } from './art.js';

export const JP_LABEL = { mini: 'MINI', minor: 'MINOR', major: 'MAJOR', maxi: 'MAXI', grand: 'GRAND' };

export function valLabel(v, betCents) {
  if (!v) return '';
  if (v.u != null) return fmtShort(Math.round(v.u * betCents));
  if (v.jp) return JP_LABEL[v.jp];
  if (v.x) return `×${v.x}`;
  return '';
}

// Hand-painted tiles cut from the design drafts (img/sym/<machine>/<symbol>.webp). Symbols not listed keep the SVG art. Rebuild this list with tools/sync-painted.mjs.
export const PAINTED = {
  carnival: 'A BA CA E EL J K PO Q T TI W',
  cosmic: 'A AL J K MO Q RO S ST T UF W',
  fruit: 'BE BR CH GR LE ME OR S7 ST',
  koi: 'A CH EN FA J K LA Q S T W orb-coin',
  kraken: 'A AN CO G J K Q S SH SW T W orb-gold',
  neon: 'B1 B2 B3 B7 P W',
  opal: 'A BI CR J K KA KO Q T W orb-opal',
  panda: 'A BA K LO PE PH Q S T TI W',
  reef: 'A CB FI J K N OC PU Q S SH T W',
  rhino: 'A GI HI J K LI Q R S T W ZE',
  ruby: 'B1 B2 B3 G7 W',
  sapphire: 'B1 B2 B3 CH S7 W',
  stallion: 'A BE DE EA HO J K N Q S T W WO',
  volcano: 'A FL HI J K PI Q T TU W orb-lava',
};
const PSET = Object.fromEntries(Object.entries(PAINTED).map(([k, v]) => [k, new Set(v.split(' '))]));
const painted = (m, key) => (PSET[m.def.id]?.has(key)
  ? `<img class="paint" src="img/sym/${m.def.id}/${key}.webp" alt="" draggable="false" decoding="async">` : '');

const use = (m, key) => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><use href="#a-${m.def.id}-${key}"/></svg>`;

// A cash orb, coin or prize plaque with its value
export function orbHTML(m, v, orb, betCents) {
  const key = v?.jp ? `orb-${v.jp}` : v?.x ? 'orb-boost' : `orb-${orb}`;
  const cls = v?.jp ? ` jp jp-${v.jp}` : v?.x ? ' boost' : '';
  const p = !v?.jp && !v?.x && painted(m, `orb-${orb}`);
  if (p) return `<div class="sym orb painted o-${orb}">${p}<span class="val">${valLabel(v, betCents)}</span></div>`;
  return `<div class="sym orb o-${orb}${cls}">${use(m, key)}<span class="val">${valLabel(v, betCents)}</span></div>`;
}

export function symHTML(m, id, o = {}) {
  const s = m.sym[id];
  if (!s || s.kind === 'blank') return '<div class="sym blank"></div>';
  const p = !s.orb && painted(m, id);
  if (p) {
    const k = s.kind ? ` k-${s.kind}${s.kind === 'wild' ? ' wild' : ''}` : '';
    return `<div class="sym painted${k}">${p}${s.kind === 'wild' && o.wm > 1 ? `<em>×${o.wm}</em>` : ''}</div>`;
  }
  if (s.card) return `<div class="sym card">${use(m, `c${s.card}`)}</div>`;
  if (s.seven) return `<div class="sym seven">${use(m, `seven-${s.seven}`)}</div>`;
  if (s.bar) return `<div class="sym bars">${use(m, `bar${s.bar}`)}</div>`;
  if (s.spin) return `<div class="sym spinsym">${use(m, 'spin')}</div>`;
  if (s.gem) return `<div class="sym gemwild">${use(m, `gem-${s.gem}`)}</div>`;
  if (s.kind === 'wild') {
    return `<div class="sym wild">${use(m, 'wild')}<span class="wemo">${s.sub || ''}</span>${o.wm > 1 ? `<em>×${o.wm}</em>` : ''}</div>`;
  }
  if (s.orb) return orbHTML(m, o.v, s.orb, o.bet);
  const drawn = drawnKey(s);
  if (drawn) return `<div class="sym drawn d-${drawn}${s.kind ? ' k-' + s.kind : ''}">${use(m, drawn)}</div>`;
  if (s.kind === 'scatter' || s.kind === 'bonus' || s.kind === 'collector') {
    return `<div class="sym medal k-${s.kind}">${use(m, s.kind)}<span class="pic">${s.e}</span></div>`;
  }
  return `<div class="sym tile">${use(m, `tile${tileIndex(m, id)}`)}<span class="pic">${s.e}</span><i class="gloss"></i></div>`;
}

export const cellHTML = (m, id, o) => `<div class="cell">${symHTML(m, id, o)}</div>`;

// Plain-text name of a symbol for messages ("4× 🦘")
export function symText(m, id) {
  const s = m.sym[id];
  if (!s) return '';
  if (s.card) return s.card;
  if (s.seven) return '7s';
  if (s.bar) return ['', 'BAR', 'DOUBLE BAR', 'TRIPLE BAR'][s.bar];
  if (s.gem) return `${s.t} WILD`;
  if (s.kind === 'wild') return 'WILD';
  return s.e || id;
}
