// Lobby, stats and page switching.
import { MACHINES, FAMILIES, getMachine } from './engine/engine.js';
import { store, fmt, fmtShort, START_BALANCE, TOP_UP } from './store.js';
import { denomsFor, denomLabel, hasJackpots } from './bet.js';
import { openSettings, applyLook } from './settings.js';
import { sfx, unlock, setMuted } from './audio.js';
import { MachineView } from './machine.js';
import { VOL } from './info.js';

const root = document.getElementById('app');
let view = null;

setMuted(store.muted);
applyLook();
document.addEventListener('pointerdown', unlock, { capture: true });

function grandUnits(def) {
  const ms = store.machine(def.id);
  const k = def.jackpots.grand ? 'grand' : null;
  if (!k) return null;
  return ms.jpc?.[k] ?? def.jackpots[k].usd * 100;
}

function topBar() {
  return `<header class="ltop">
    <div class="brand"><h1>POKIES</h1><small>Free play · no real money</small></div>
    <div class="lbal"><small>BALANCE</small><b>${fmt(store.balance)}</b></div>
    <nav>
      <button class="topup" title="Add free credit">+ ${fmtShort(TOP_UP)}</button>
      <a class="nbtn" href="#/stats" title="Stats">📊</a>
      <button class="nbtn mute" title="Sound">${store.muted ? '🔇' : '🔊'}</button>
      <button class="nbtn lgear" title="Settings">⚙︎</button>
    </nav>
  </header>`;
}
function wireTop() {
  root.querySelector('.topup').onclick = () => { store.topUp(); sfx.coin(); render(); };
  root.querySelector('.lgear').onclick = () => openSettings(null);
  root.querySelector('.mute').onclick = (e) => { store.muted = !store.muted; setMuted(store.muted); e.currentTarget.textContent = store.muted ? '🔇' : '🔊'; };
}

function lobby() {
  const card = (d) => {
    const t = d.theme, g = grandUnits(d);
    return `<a class="mcard" href="#/m/${d.id}" style="--bg1:${t.bg1};--bg2:${t.bg2};--accent:${t.accent};--accent2:${t.accent2};--frame:${t.frame}">
      <div class="mc-top"><span class="mc-icon"><i>${d.icon}</i></span><span class="mc-rtp" title="Return to player">${(d.rtp * 100).toFixed(1)}%</span></div>
      <h3>${d.name}</h3>
      <p>${d.tagline}</p>
      <div class="mc-play">${d.pay.type === 'ways' ? (d.rows === 4 ? '1024 ways' : '243 ways') : `${d.pay.lines} line${d.pay.lines > 1 ? 's' : ''}`}${hasJackpots(d) && d.pay.lines > 1 ? ' ×1–×10' : ''} · ${denomsFor(d).map(denomLabel).filter((_, i, a) => i === 0 || i === a.length - 1).join(' to ')}</div>
      <div class="mc-foot"><span class="vol" title="Volatility: ${VOL[d.vol]}">${'<i class="on"></i>'.repeat(d.vol)}${'<i></i>'.repeat(5 - d.vol)}</span>${g != null ? `<span class="mc-jp">GRAND ${fmtShort(Math.round(g))}</span>` : ''}</div>
    </a>`;
  };
  root.innerHTML = `<div class="lobby">${topBar()}
    <main>${FAMILIES.map((f) => `<section class="fam"><h2>${f.name}<small>${f.blurb}</small></h2>
      <div class="cards">${MACHINES.filter((d) => d.family === f.id).map(card).join('')}</div></section>`).join('')}
    </main>
    <footer>Just for fun: no real money, nothing to buy, nothing to cash out. Every machine has its own payout rate (RTP) and volatility. Higher volatility means rarer but bigger wins.</footer>
  </div>`;
  wireTop();
}

function stats() {
  const all = store.allStats();
  const rows = MACHINES.filter((d) => all[d.id]?.spins).map((d) => ({ d, s: all[d.id] }));
  const tot = rows.reduce((a, { s }) => ({ spins: a.spins + s.spins, bet: a.bet + s.bet, won: a.won + s.won, feats: a.feats + s.feats, jackpots: a.jackpots + s.jackpots, best: Math.max(a.best, s.best), gambles: a.gambles + (s.gambles || 0), gnet: a.gnet + (s.gnet || 0) }), { spins: 0, bet: 0, won: 0, feats: 0, jackpots: 0, best: 0, gambles: 0, gnet: 0 });
  const ret = (s) => (s.bet ? `${((s.won / s.bet) * 100).toFixed(1)}%` : '—');
  root.innerHTML = `<div class="lobby statsv">${topBar()}
    <main>
      <div class="sv-head"><a href="#/" class="backlink">‹ Lobby</a><h2>Your stats</h2></div>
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
        <tbody>${rows.map(({ d, s }) => `<tr><td><a href="#/m/${d.id}">${d.icon} ${d.name}</a></td><td>${s.spins.toLocaleString()}</td><td>${fmt(s.bet)}</td><td>${fmt(s.won)}</td><td class="${s.won >= s.bet ? 'up' : 'down'}">${ret(s)}</td><td>${(d.rtp * 100).toFixed(1)}%</td><td>${fmt(s.best)}</td><td>${s.feats}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="empty">No spins yet. Pick a machine in the lobby.</p>'}
      <p class="note">“Your return” is what you've actually won back per dollar bet, gambles included. Over thousands of spins it drifts toward the machine's RTP; over a few hundred it can be far above or below.</p>
      <div class="sv-btns"><button class="rs">Reset stats</button><button class="ra">Reset everything</button></div>
    </main>
  </div>`;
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
