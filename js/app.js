// Lobby, stats and page switching.
import { MACHINES, FAMILIES, getMachine } from './engine/engine.js';
import { store, fmt, fmtShort, START_BALANCE, TOP_UP } from './store.js';
import { denomsFor, denomLabel } from './bet.js';
import { openSettings, applyLook, applyMotion } from './settings.js';
import { sfx, unlock, setMuted } from './audio.js';
import { MachineView } from './machine.js';
import { VOL } from './info.js';
import { openFeatureMode, oddsText } from './feature.js';

const root = document.getElementById('app');
let view = null;

setMuted(store.muted);
applyLook();
applyMotion();
document.addEventListener('pointerdown', unlock, { capture: true });

// The linked jackpot sign shows the biggest Grand and Major on the floor right now. Minor and Mini are worth
// 5,000 and 1,000 credits, so they're shown at the smallest denomination (1c) and go up with it.
function linkSign() {
  const top = (k) => Math.max(0, ...MACHINES.filter((d) => d.jackpots?.[k]).map((d) => {
    const j = d.jackpots[k];
    return j.usd ? store.wallet().jpc(d.id)[k] ?? j.usd * 100 : j.cr;
  }));
  const plaques = [['GRAND', 'grand', '#ff5fc8', '#b0057a'], ['MAJOR', 'major', '#ffb23a', '#c25400'], ['MINOR', 'minor', '#5ec8ff', '#0a5fc4'], ['MINI', 'mini', '#7dff6b', '#149a2a']];
  return `<div class="link"><div class="link-in">${plaques.map(([n, k, c, d]) => `<div class="ljp" style="--c:${c};--d:${d}"><small>${n}</small><b>${fmt(Math.round(top(k)))}</b></div>`).join('')}</div></div>`;
}

const muteLabel = () => (store.muted ? 'Sound off' : 'Sound on');
function topBar(here) {
  const fm = store.featureMode;
  return `<header class="ltop">
    <div class="lbal"><small>${fm.on ? 'FEATURE MODE CREDIT' : 'CREDIT'}</small><b>${fmt(store.wallet().balance)}</b></div>
    <nav>
      <button class="pill fmode${fm.on ? ' on' : ''}" aria-pressed="${fm.on}">Feature mode${fm.on ? `: ${oddsText(fm.n)}` : ''}</button>
      <button class="pill go topup" title="Add free credit">+ ${fmtShort(TOP_UP)}</button>
      ${here === 'stats' ? '<a class="pill blue" href="#/">Lobby</a>' : '<a class="pill blue" href="#/stats">Stats</a>'}
      <button class="pill mute">${muteLabel()}</button>
      <button class="pill gold lgear">Settings</button>
    </nav>
  </header>`;
}
function wireTop() {
  root.querySelector('.topup').onclick = () => { store.wallet().topUp(); sfx.coin(); render(); };
  root.querySelector('.fmode').onclick = () => openFeatureMode(render);
  root.querySelector('.lgear').onclick = () => openSettings(null);
  root.querySelector('.mute').onclick = (e) => { store.muted = !store.muted; setMuted(store.muted); e.currentTarget.textContent = muteLabel(); };
}

// In landscape the lobby stands on a stage: curtains, footlights, spotlights and a showgirl on each side.
const side = (who, pos) => `<div class="side ${pos}" aria-hidden="true">
  <div class="curtain"></div><div class="tassel"></div>
  <img class="girl" src="img/${who}.webp" alt="" loading="lazy" decoding="async">
  <div class="beam"></div><div class="footlights"></div>
</div>`;
const hall = (inner, cls = '') => `<div class="hall">${side('showgirl-blonde', 'l')}<div class="lobby ${cls}">${inner}</div>${side('showgirl-brunette', 'r')}</div>`;
const decor = `<div class="rays"></div>
  <span class="spark" style="left:12%;top:120px"></span><span class="spark" style="left:84%;top:90px;--k:1.4"></span>
  <span class="spark" style="left:70%;top:250px;--k:.7"></span><span class="spark" style="left:24%;top:280px;--k:.8"></span>
  <span class="lcoin big" style="left:6%;top:170px;--s:64px;--r:-20deg">$</span><span class="lcoin big" style="left:15%;top:255px;--s:38px;--r:25deg">$</span>
  <span class="lcoin big" style="right:8%;top:150px;--s:58px;--r:18deg">$</span><span class="lcoin" style="right:17%;top:265px;--s:34px;--r:-30deg">$</span>`;
const FAM_COLOURS = ['#ff2fb4', '#34e5ff', '#ffcc33', '#45f25a', '#ff8a2a'];

function lobby() {
  const card = (d) => {
    const t = d.theme, g = grandUnits(d);
    const play = `${d.pay.type === 'ways' ? (d.rows === 4 ? '1024 ways' : '243 ways') : `${d.pay.lines} line${d.pay.lines > 1 ? 's' : ''}`}`;
    const dn = denomsFor(d).map(denomLabel);
    return `<a class="mcard" href="#/m/${d.id}" style="--c:${t.accent};--d:${t.bg2};--e:${t.bg1}">
      <div class="arch"><i>${d.icon}</i><em title="Return to player">${(d.rtp * 100).toFixed(1)}%</em></div>
      <div class="glass"><h3>${d.name} <small class="like">(like ${d.like})</small></h3><p>${d.tagline}</p></div>
      <div class="foot"><span>${play}, ${dn[0]}${dn.length > 1 ? `–${dn[dn.length - 1]}` : ''}<span class="vol" title="Volatility: ${VOL[d.vol]}">${'<i class="on"></i>'.repeat(d.vol)}${'<i></i>'.repeat(5 - d.vol)}</span></span>${g != null ? `<b title="Grand jackpot">${fmtShort(Math.round(g))}</b>` : ''}</div>
    </a>`;
  };
  root.innerHTML = hall(`${decor}${topBar('lobby')}
    <div class="lsign"><div class="logo"><span data-t="POKIES">POKIES</span></div><div class="ring"></div><p class="tagline">Free play. No real money. All the fun of the pub.</p></div>
    ${linkSign()}
    <main>${FAMILIES.map((f, i) => `<section class="fam" style="--c:${FAM_COLOURS[i % FAM_COLOURS.length]}"><h2><span>${f.name}</span><small>${f.blurb}</small></h2>
      <div class="cards">${MACHINES.filter((d) => d.family === f.id).map(card).join('')}</div></section>`).join('')}
    </main>
    <footer>Just for fun: no real money, nothing to buy, nothing to cash out. Every machine has its own payout rate (RTP) and volatility. Higher volatility means rarer but bigger wins.</footer>`);
  wireTop();
}

function grandUnits(def) {
  const k = def.jackpots.grand ? 'grand' : null;
  if (!k) return null;
  return store.wallet().jpc(def.id)[k] ?? def.jackpots[k].usd * 100;
}

function stats() {
  const all = store.allStats();
  const rows = MACHINES.filter((d) => all[d.id]?.spins).map((d) => ({ d, s: all[d.id] }));
  const tot = rows.reduce((a, { s }) => ({ spins: a.spins + s.spins, bet: a.bet + s.bet, won: a.won + s.won, feats: a.feats + s.feats, jackpots: a.jackpots + s.jackpots, best: Math.max(a.best, s.best), gambles: a.gambles + (s.gambles || 0), gnet: a.gnet + (s.gnet || 0) }), { spins: 0, bet: 0, won: 0, feats: 0, jackpots: 0, best: 0, gambles: 0, gnet: 0 });
  const ret = (s) => (s.bet ? `${((s.won / s.bet) * 100).toFixed(1)}%` : '—');
  root.innerHTML = hall(`${topBar('stats')}
    <main>
      <div class="sv-head"><h2>Your stats</h2></div>
      ${store.featureMode.on ? '<p class="note">Feature mode is on, so spins aren’t being added here.</p>' : ''}
      <div class="tiles">
        <div><small>Spins</small><b>${tot.spins.toLocaleString()}</b></div>
        <div><small>Total bet</small><b>${fmt(tot.bet)}</b></div>
        <div><small>Total won</small><b>${fmt(tot.won)}</b></div>
        <div class="${tot.won - tot.bet >= 0 ? 'up' : 'down'}"><small>Net</small><b>${fmt(tot.won - tot.bet)}</b></div>
        <div><small>Your return</small><b>${ret(tot)}</b></div>
        <div><small>Biggest win</small><b>${fmt(tot.best)}</b></div>
        <div><small>Features</small><b>${tot.feats.toLocaleString()}</b></div>
        <div><small>Top-ups</small><b>${store.topups} × ${fmtShort(TOP_UP)}</b></div>
        <div class="${tot.gnet >= 0 ? 'up' : 'down'}"><small>Gambles · net</small><b>${tot.gambles.toLocaleString()} · ${fmt(tot.gnet)}</b></div>
      </div>
      ${rows.length ? `<div class="tablewrap"><table class="st">
        <thead><tr><th>Machine</th><th>Spins</th><th>Bet</th><th>Won</th><th>Your return</th><th>Machine RTP</th><th>Best win</th><th>Features</th></tr></thead>
        <tbody>${rows.map(({ d, s }) => `<tr><td><a href="#/m/${d.id}">${d.icon} ${d.name} <small class="like">(like ${d.like})</small></a></td><td>${s.spins.toLocaleString()}</td><td>${fmt(s.bet)}</td><td>${fmt(s.won)}</td><td class="${s.won >= s.bet ? 'up' : 'down'}">${ret(s)}</td><td>${(d.rtp * 100).toFixed(1)}%</td><td>${fmt(s.best)}</td><td>${s.feats}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="empty">No spins yet. Pick a machine in the lobby.</p>'}
      <p class="note">“Your return” is what you've actually won back per dollar bet, gambles included. Over thousands of spins it drifts toward the machine's RTP; over a few hundred it can be far above or below.</p>
      <div class="sv-btns"><button class="rs">Reset stats</button><button class="ra">Reset everything</button></div>
    </main>`, 'statsv');
  wireTop();
  root.querySelector('.rs').onclick = () => { if (confirm('Clear all stats? Your balance stays.')) { store.resetStats(); render(); } };
  root.querySelector('.ra').onclick = () => {
    if (confirm(`Reset everything? Balance goes back to ${fmt(START_BALANCE)}, and stats, bets and jackpots reset.`)) { store.resetAll(); render(); }
  };
}

function render() {
  view?.destroy?.();
  view = null;
  document.querySelectorAll('.modal').forEach((el) => el.remove());
  const h = location.hash.replace(/^#\/?/, '');
  const mm = h.match(/^m\/(\w+)/);
  document.body.className = '';
  if (mm && MACHINES.some((d) => d.id === mm[1])) {
    document.body.className = 'in-machine';
    view = new MachineView(mm[1], { render });
    view.mount(root);
  } else if (h === 'stats') {
    stats();
  } else {
    lobby();
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
render();

// iOS zooms when two taps land close together, even with touch-action set. Treat the second tap as an ordinary tap.
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const now = e.timeStamp;
  const quick = now - lastTouchEnd < 350;
  lastTouchEnd = now;
  if (!quick || e.touches.length || e.changedTouches.length !== 1) return;
  const t = e.target instanceof Element ? e.target : e.target.parentElement;
  if (!t || t.closest('input, textarea, select')) return;
  e.preventDefault();
  t.closest('button, a[href]')?.click();
}, { passive: false });

// Offline support. Installed apps can stay open for days, so look for a new version whenever the app comes back
// on screen, and switch to it only in the lobby or stats (never mid-spin).
// On this computer's preview server the worker is off (add ?sw to test it), so edits show up straight away.
const devHost = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !location.search.includes('sw');
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !devHost) {
  const hadController = !!navigator.serviceWorker.controller;
  let updateReady = false;
  const calm = () => !location.hash.startsWith('#/m/');
  navigator.serviceWorker.register('sw.js').then((reg) => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || updateReady) return;
    updateReady = true;
    if (calm()) location.reload();
  });
  window.addEventListener('hashchange', () => { if (updateReady && calm()) location.reload(); });
}

// keep the warm-up cost off the first spin: compile every machine's reels now
setTimeout(() => MACHINES.forEach((d) => getMachine(d.id)), 300);
