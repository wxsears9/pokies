// The gamble, the way Australian pokies do it. After a win you can guess the colour of the next card to double
// the win, or its suit to make it 4×. A wrong guess loses that win. Up to 5 gambles in a row, up to the gamble limit.
// It's a fair game (1 in 2, or 1 in 4), so it doesn't change a machine's payout rate.
// Every guess is settled the moment you make it, so leaving the screen mid-gamble always keeps what you had.
import { store, fmt } from './store.js';
import { sfx } from './audio.js';

export const GAMBLE_LIMIT = 500000; // $5,000, in cents
export const GAMBLE_TRIES = 5;
export const canGamble = (cents) => cents > 0 && cents * 2 <= GAMBLE_LIMIT;

const SUITS = { h: { s: '♥', red: true, name: 'Hearts' }, d: { s: '♦', red: true, name: 'Diamonds' }, c: { s: '♣', red: false, name: 'Clubs' }, s: { s: '♠', red: false, name: 'Spades' } };
const PICK_KEYS = { r: 'red', b: 'black', h: 'h', d: 'd', c: 'c', s: 's' };
export const HIST_LEN = 5;

// Only the suit matters, so the cards show just their suit, like the club machines. Older saves stored a rank too
// ('10h'), so read the suit from the last letter.
const suitOf = (id) => SUITS[id.slice(-1)];
const cardHTML = (id) => {
  const su = suitOf(id);
  return `<div class="gface ${su.red ? 'red' : 'blk'}"><i>${su.s}</i><span>${su.s}</span><i class="rot">${su.s}</i></div>`;
};
const miniHTML = (id) => `<i class="${suitOf(id).red ? 'red' : 'blk'}" title="${suitOf(id).name}">${suitOf(id).s}</i>`;
const suitBtn = (k) => `<button data-pick="${k}" class="gb-suit ${SUITS[k].red ? 'red' : 'blk'}" aria-label="${SUITS[k].name}">${SUITS[k].s}</button>`;

export function pickKey(key) { return PICK_KEYS[key.toLowerCase()]; }

export async function runGamble(v, cents) {
  const st = v.wallet.stat(v.id);
  st.gambles ??= 0;
  st.gnet ??= 0;
  const hist = (v.ms.gh ??= []);
  let amt = cents, left = GAMBLE_TRIES;

  const lay = document.createElement('div');
  lay.className = 'gamblefx';
  lay.addEventListener('pointerdown', (e) => e.stopPropagation());
  const H = v.stage.clientHeight, W = v.stage.clientWidth;
  const ch = Math.round(Math.max(78, Math.min(H * 0.42, W * 0.36, 290)));
  lay.style.setProperty('--ch', `${ch}px`);
  lay.innerHTML = `
    <div class="gb-boxes">
      <div class="gb-box"><small>Red / Black<br>gamble to win</small><b class="gb-c"></b></div>
      <div class="gb-box gb-main"><small>Gamble amount</small><b class="gb-amt"></b><em class="gb-left"></em></div>
      <div class="gb-box"><small>Suit<br>gamble to win</small><b class="gb-s"></b></div>
    </div>
    <div class="gb-table">
      <div class="gb-wing">
        <div class="gb-suits">${suitBtn('d')}${suitBtn('h')}</div>
        <button class="gb-col gb-red" data-pick="red">RED</button>
        <div class="gb-deck"><small>Next cards</small><span><i></i><i></i><i></i></span></div>
      </div>
      <div class="gcard"><div class="gc-in"><div class="gback"></div><div class="gfront"></div></div></div>
      <div class="gb-wing">
        <div class="gb-suits">${suitBtn('c')}${suitBtn('s')}</div>
        <button class="gb-col gb-black" data-pick="black">BLACK</button>
        <div class="gb-hist"><small>Last ${HIST_LEN} cards</small><span></span></div>
      </div>
    </div>
    <div class="gb-rules">
      <p>Gamble amount is <b>doubled</b> if Red or Black is right and <b>quadrupled</b> if the suit is right.
      Up to ${GAMBLE_TRIES} gambles in a row. Win limit is ${fmt(GAMBLE_LIMIT)}.</p>
      <p class="gb-msg">Press a suit, Red or Black to gamble. Press Take Win to keep it.</p>
    </div>`;
  v.stage.appendChild(lay);
  const q = (s) => lay.querySelector(s);
  const card = q('.gcard'), msg = q('.gb-msg');
  const picks = [...lay.querySelectorAll('[data-pick]')];

  const show = () => {
    q('.gb-amt').textContent = fmt(amt);
    q('.gb-left').textContent = `${left} gamble${left === 1 ? '' : 's'} left`;
    q('.gb-c').textContent = amt * 2 <= GAMBLE_LIMIT ? fmt(amt * 2) : '—';
    q('.gb-s').textContent = amt * 4 <= GAMBLE_LIMIT ? fmt(amt * 4) : 'over limit';
  };
  // The last cards drawn, newest first. It updates the moment each card is turned over.
  const showHist = (fresh) => {
    q('.gb-hist span').innerHTML = hist.slice(0, HIST_LEN).map(miniHTML).join('') || '<em>none yet</em>';
    if (fresh) q('.gb-hist span > i')?.classList.add('new');
  };
  showHist(false);
  const enable = (on) => {
    for (const b of picks) b.disabled = !on || (b.dataset.pick.length === 1 && amt * 4 > GAMBLE_LIMIT);
  };

  let reason = '';
  try {
    while (true) {
      if (!left) { reason = 'No gambles left'; break; }
      if (amt * 2 > GAMBLE_LIMIT) { reason = `Gamble limit is ${fmt(GAMBLE_LIMIT)}`; break; }
      show();
      enable(true);
      card.classList.remove('up');
      card.classList.add('wait');
      const pick = await new Promise((done) => {
        const gone = setInterval(() => { if (v.dead) finish(null); }, 200);
        function finish(p) { clearInterval(gone); v.gambleTake = null; v.gamblePick = null; done(p); }
        v.gambleTake = () => finish(null);
        v.gamblePick = (p) => { const b = picks.find((x) => x.dataset.pick === p); if (b && !b.disabled) finish(p); };
        for (const b of picks) b.onclick = () => finish(b.dataset.pick);
      });
      enable(false);
      if (!pick) break;

      // settle this guess straight away
      const id = 'hdcs'[v.rng.int(4)];
      const su = SUITS[id];
      const colour = pick === 'red' || pick === 'black';
      const won = colour ? su.red === (pick === 'red') : id === pick;
      const next = won ? amt * (colour ? 2 : 4) : 0;
      v.wallet.balance += next - amt;
      st.won += next - amt;
      st.gnet += next - amt;
      st.gambles++;
      st.best = Math.max(st.best, next);
      hist.unshift(id);
      hist.splice(HIST_LEN);
      store.save();
      amt = next;
      left--;

      // reveal
      sfx.click();
      card.classList.remove('wait');
      q('.gfront').innerHTML = cardHTML(id);
      card.classList.add('up');
      showHist(true);
      await v.wait(480);
      v.updateBalance();
      v.setWin(amt);
      show();
      if (won) {
        sfx.win(colour ? 3 : 5);
        msg.textContent = `${colour ? (su.red ? 'Red' : 'Black') : su.name} wins! ${fmt(amt)}`;
        lay.classList.add('gwin');
        await v.wait(1100);
        lay.classList.remove('gwin');
        card.classList.remove('up');
        await v.wait(320);
      } else {
        sfx.lose();
        msg.textContent = `${su.name}. No win this time`;
        lay.classList.add('glose');
        await v.wait(1500);
        break;
      }
    }
    if (amt && reason) { msg.textContent = `${reason}. You keep ${fmt(amt)}`; enable(false); await v.wait(1500); }
  } finally {
    v.gambleTake = null;
    v.gamblePick = null;
    lay.remove();
  }
  return amt;
}
