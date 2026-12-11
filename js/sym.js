// How each symbol looks. Symbols are emoji or styled text, so there are no image files to download.
import { fmtShort } from './store.js';

export const JP_LABEL = { mini: 'MINI', minor: 'MINOR', major: 'MAJOR', maxi: 'MAXI', grand: 'GRAND' };

export function valLabel(v, betCents) {
  if (!v) return '';
  if (v.u != null) return fmtShort(Math.round(v.u * betCents));
  if (v.jp) return JP_LABEL[v.jp];
  if (v.x) return `×${v.x}`;
  return '';
}

export function symHTML(m, id, o = {}) {
  const s = m.sym[id];
  if (!s || s.kind === 'blank') return '<div class="sym blank"></div>';
  if (s.card) return `<div class="sym card c${s.card}">${s.card}</div>`;
  if (s.seven) return `<div class="sym seven s-${s.seven}"><b>7</b></div>`;
  if (s.bar) return `<div class="sym bars n${s.bar}">${'<i>BAR</i>'.repeat(s.bar)}</div>`;
  if (s.spin) return '<div class="sym spinsym"><i>SPIN</i></div>';
  if (s.gem) return `<div class="sym gemwild g-${s.gem}"><i></i><b>${s.t}</b></div>`;
  if (s.kind === 'wild') {
    return `<div class="sym wild"><span class="wi">${s.sub || ''}</span><b>${s.t || 'WILD'}</b>${o.wm > 1 ? `<em>×${o.wm}</em>` : ''}</div>`;
  }
  if (s.orb) {
    const v = o.v;
    const cls = v?.jp ? ` jp jp-${v.jp}` : v?.x ? ' boost' : '';
    return `<div class="sym orb o-${s.orb}${cls}"><span>${valLabel(v, o.bet)}</span></div>`;
  }
  return `<div class="sym emo${s.cls ? ' ' + s.cls : ''}${s.kind ? ' k-' + s.kind : ''}"><span>${s.e}</span></div>`;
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
