// The paytable / rules sheet for a machine, shown at the player's current bet.
import { fmt } from './store.js';
import { symHTML, symText, JP_LABEL } from './sym.js';
import { TUNING } from './engine/engine.js';
import { GAMBLE_LIMIT, GAMBLE_TRIES } from './gamble.js';

export const VOL = ['', 'Low', 'Low–medium', 'Medium', 'High', 'Very high'];
const JP_ORDER = ['grand', 'maxi', 'major', 'minor', 'mini'];

const icon = (m, id) => `<span class="pt-sym">${symHTML(m, id, {})}</span>`;

export function featureText(m, f) {
  const d = m.def, s = (id) => symText(m, id);
  switch (f.type) {
    case 'holdspin': return `${f.trigger} or more ${s(f.sym) || 'cash symbols'} start <b>Hold &amp; Spin</b>. They lock in place and you get 3 respins. Every new one that lands also locks and resets the respins to 3. Each shows a cash prize or a jackpot. Fill all ${d.reels * d.rows} spots to win the <b>GRAND</b>.${f.extra ? ' A <b>Golden Koi ×2</b> can land during the feature and doubles every coin.' : ''}`;
    case 'rush': return `${f.trigger} or more ${s(f.sym)} (${f.fsTrigger} in free games) start the <b>Rhino Rampage</b> with 3 spins. The rhinos turn into prizes. Whenever a new rhino lands, it <b>collects every prize on screen</b>, turns into a prize itself and resets the spins to 3. At the end every prize is paid once more. Fill all ${d.reels * d.rows} spots for the <b>GRAND</b>.`;
    case 'board': return `${f.trigger} or more ${s(f.sym)} (${f.fsTrigger} in free games) start the <b>Star Board</b> with 3 spins. Stars on reels 2–4 fill their row of the 12-spot board and reset the spins to 3. Reel 1 lands boosters that stick to their row: ×2, ×3 and ×5 multipliers add up (to ×10), and MINI, MINOR and MAJOR jackpots are paid if that row has a star. A star can carry the <b>MAXI</b>. Fill all 12 spots for the <b>GRAND</b>. 3–5 stars can also start it by surprise.`;
    case 'collect': return `When ${s(f.collector)} lands on reel 1, it <b>collects every coin</b> on screen.`;
    case 'zone': return `${s(f.collector)} on reel 1 plus ${s(f.gem)} on reels 2–4 opens the <b>Cash Zone</b>: a 5×5 grid with a 2×2 zone in the bottom-left corner and 3 spins. Coins that land inside the zone are paid. Each emerald grows the zone and adds a spin.`;
    case 'match3': return 'Any spin with a wild can start the <b>Kraken Jackpot</b>: pick bubbles until three jackpots match.';
    case 'wheel':
      if (f.trigger.count) return `${s(f.trigger.sym)} on each of reels 2, 3 and 4 spins the <b>prize wheel</b>: cash, 8 or 12 free games (all wins ×${f.fs?.mult || 1}), MINI, MINOR, or <b>▲ OUTER</b> for the outer wheel with bigger prizes, the MAJOR and the GRAND.`;
      return 'SPIN on the payline of reel 3 spins the <b>prize wheel</b>: cash prizes up to 500× your bet, the MAJOR or the GRAND. The chance of each segment is weighted, like a real machine.';
    case 'freespins': {
      if (f.choice) return `3 ${s(f.sym)} on reels 1–3 let you <b>choose your free games</b>. ${f.note}:<ul>${f.choice.map((o) => `<li>${o.spins} free games, wild ×${o.mults.join(' / ×')}</li>`).join('')}</ul>3 more ${s(f.sym)} during free games win the same again.`;
      const aw = Object.entries(f.awards);
      const list = aw.length > 1 && new Set(aw.map(([, n]) => n)).size > 1 ? aw.map(([k, n]) => `${k} pay ${n}`).join(', ') : `${aw[0][1]}`;
      return `3 or more ${s(f.sym)} anywhere ${aw.length > 1 && list.includes('pay') ? `award free games (${list})` : `award <b>${list} free games</b>`}.${f.note ? ` ${f.note}.` : ''}${f.mult > 1 ? ` All wins ×${f.mult}.` : ''}${f.retrig ? ' Free games can be won again during free games.' : ''}`;
    }
    default: return '';
  }
}

export function openInfo(v) {
  const m = v.m, d = m.def, bet = v.betCents, t = TUNING[d.id] || {};
  const money = (u) => fmt(Math.round(u * bet));
  const L = v.ms.lines || d.pay.lines;
  const way = d.pay.type === 'ways' ? (d.rows === 4 ? '1024 ways' : '243 ways') : d.pay.lines > 1 ? `${L} of ${d.pay.lines} lines` : '1 line';
  const feats = d.features;
  const freq = (type) => (t.freq?.[type] ? ` <i class="freq">About 1 in ${t.freq[type]} spins.</i>` : '');

  let pays = '';
  if (d.pay.type === 'classic') {
    const ruleLabel = (r) => {
      if (r.all) return r.all.length > 1 ? `<span class="pt-any">ANY 3</span>${r.all.map((id) => icon(m, id)).join('')}` : icon(m, r.all[0]).repeat(3);
      return `${r.left ? '' : 'Any '}${r.count}× ${icon(m, r.of[0])}${r.left ? ' from the left' : ''}`;
    };
    pays = `<table class="pt">${d.rules.map((r) => `<tr><td>${ruleLabel(r)}</td><td>${money(r.pay * v.unit)}</td></tr>`).join('')}</table>`;
    if (d.wildMult) pays += `<div class="note wnote">${icon(m, d.wild)}<span>is wild for every symbol and multiplies the win ×${d.wildMult.v} (two wilds ×${d.wildMult.v ** 2}).</span></div>`;
    if (d.pay.lines > 1) pays += '<p class="note">5 lines: the three rows and both diagonals.</p>';
  } else {
    const per = d.pay.type === 'ways' ? 'per way' : 'per line';
    const rows = m.ids.filter((id) => m.sym[id].pays).map((id) => {
      const p = m.sym[id].pays;
      const cells = Object.keys(p).sort((a, b) => b - a).map((k) => `<span><small>${k}×</small> ${money(p[k] * v.unit)}</span>`).join('');
      return `<div class="pt-row">${icon(m, id)}<div class="pt-p">${cells}</div></div>`;
    }).join('');
    pays = `<p class="note">Wins pay left to right on adjacent reels, ${per}, at your bet of ${fmt(bet)} (${v.betLabel}).${d.pay.type === 'ways' ? ' Ways multiply: two matching symbols on a reel double the win.' : ' Only the highest win on each line pays.'}</p><div class="pt-grid">${rows}</div>`;
    if (d.wild) pays += `<div class="note wnote">${icon(m, d.wild)}<span>substitutes for all paying symbols${d.wildMult?.mode === 'once' ? ' and <b>doubles</b> any win it is part of' : ''}${m.strips.base[0].includes(d.wild) ? '' : ' and lands on reels 2–' + (m.strips.base[4]?.includes(d.wild) ? 5 : 4)}.</span></div>`;
  }
  if (d.scatter) {
    const sp = d.scatter.pays;
    pays += `<div class="pt-row">${icon(m, d.scatter.sym)}<div class="pt-p">${Object.keys(sp).sort((a, b) => b - a).map((k) => `<span><small>${k}×</small> ${money(m.scatterPays[k])}</span>`).join('')}</div></div><p class="note">Scatter wins pay anywhere on screen.</p>`;
  }

  const jps = JP_ORDER.filter((k) => d.jackpots[k]);
  const jc = v.jpCtx();
  const jpNote = (j) => j.cr ? `${j.cr.toLocaleString()} credits: set by the denomination` : j.rate ? `starts at ${fmt(j.usd * 100)}, grows with every bet` : 'fixed amount';
  const jpHtml = jps.length ? `<h4>Jackpots</h4><table class="pt">${jps.map((k) => `<tr><td><b class="jpname jp-${k}">${JP_LABEL[k]}</b></td><td>${fmt(Math.round(jc.cents[k]))}</td><td class="note">${jpNote(d.jackpots[k])}</td></tr>`).join('')}</table>
    <p class="note">${d.jackpots.mini ? `Like the link games in Australian pubs, the MINI and MINOR follow the denomination: 1,000 and 5,000 credits, so $10 and $50 at 1c, $20 and $100 at 2c, $50 and $250 at 5c. The bigger jackpots are dollar amounts. ` : 'The jackpots are dollar amounts. '}Your bet changes the chances instead: the more you bet, the more often jackpots land (a jackpot worth fewer of your bets turns up more often), so the return to player is the same at any bet.${d.jackpots.mini ? ` At your bet of ${fmt(v.betCents)}, the MINI is worth ${+jc.jp.mini.toFixed(1)}× your bet.` : ''}</p>` : '';

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="sheet" style="--accent:${d.theme.accent};--bg2:${d.theme.bg2}">
    <header><span class="micon">${d.icon}</span><div><h3>${d.name} <small class="like">(like ${d.like})</small></h3><p>${d.tagline}</p></div><button class="close" aria-label="Close">✕</button></header>
    <div class="facts">
      <div><small>Return to player</small><b>${(d.rtp * 100).toFixed(1)}%</b></div>
      <div><small>Volatility</small><b>${VOL[d.vol]}</b></div>
      <div><small>Wins on</small><b>${t.hit ? `${Math.round(t.hit * 100)}%` : '—'}</b><small>of spins${d.pay.lines > 1 ? ', all lines' : ''}</small></div>
      <div><small>Plays</small><b>${way}</b></div>
    </div>
    ${feats.length ? `<h4>Features</h4><ul class="feats">${feats.map((f) => `<li>${featureText(m, f)}${freq(f.type)}</li>`).join('')}</ul>` : ''}
    ${jpHtml}
    <h4>Pays</h4>${pays}
    <h4>Gamble</h4>
    <p class="note">After a win, tap <b>GAMBLE</b> (or press G). Guess the next card's colour to double the win, or its suit for 4×. A wrong guess loses that win. Up to ${GAMBLE_TRIES} gambles in a row, gamble limit ${fmt(GAMBLE_LIMIT)}. Keys: R, B, H, D, C, S, and Space to take the win. It's a fair 1-in-2 (or 1-in-4) guess, so it doesn't change the return.</p>
    <p class="note small">Return to player is the long-run average measured over millions of simulated spins, including the jackpots' growth. Every spin is random and independent. No real money.</p>
  </div>`;
  const close = () => modal.remove();
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('.close')) close(); });
  document.body.appendChild(modal);
}
