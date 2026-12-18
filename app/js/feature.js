// Feature mode: you set how often features start, from every spin to about 1 spin in 20. It plays with its own credit
// and jackpots, and nothing in it counts towards your stats (see wallet() in store.js).
import { store, fmt } from './store.js';
import { MACHINES, getMachine, buyable } from './engine/engine.js';
import { sfx } from './audio.js';

export const FEATURE_MAX = 20;
export const oddsText = (n) => (n === 1 ? 'every spin' : `1 in ${n}`);

export function openFeatureMode(onClose) {
  const fm = store.featureMode;
  const none = MACHINES.filter((d) => !buyable(getMachine(d.id)).length).map((d) => d.name);
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="sheet settings fmsheet">
    <header><span class="micon">🎯</span><div><h3>Feature mode</h3><p>Choose how often a feature starts, on every machine.</p></div><button class="close" aria-label="Close">✕</button></header>
    <h4>Feature mode</h4>
    <label class="toggle"><input type="checkbox" class="fmon" ${fm.on ? 'checked' : ''}><span></span> <em></em></label>
    <h4>Chance of a feature</h4>
    <div class="speedrow">
      <span class="fmend">Every<br>spin</span>
      <input type="range" class="fmodds" min="1" max="${FEATURE_MAX}" step="1" value="${fm.n}" aria-label="One feature in this many spins, 1 to ${FEATURE_MAX}">
      <span class="fmend">1 in<br>${FEATURE_MAX}</span>
    </div>
    <div class="speedval"><b></b> <span></span></div>
    <p class="note">It's a chance on each spin, so features can bunch up or take longer. They pay out far more often than on a real machine.</p>
    <p class="note">Feature mode has its own credit (${fmt(store.wallet(true).balance)}) and jackpots. Your usual credit (${fmt(store.wallet(false).balance)}) and your stats stay as they are.</p>
    <p class="note">${none.slice(0, -1).join(', ')} and ${none.at(-1)} have no feature, so they play as normal.</p>
  </div>`;
  const q = (s) => modal.querySelector(s);
  const slider = q('.fmodds');
  const show = () => {
    const n = fm.n;
    q('.toggle em').textContent = fm.on ? 'On: spins aren’t counted in your stats' : 'Off';
    q('.speedval b').textContent = n === 1 ? 'Every spin' : `1 in ${n}`;
    q('.speedval span').textContent = n === 1 ? 'A feature on every spin' : `About one feature every ${n} spins`;
    slider.style.setProperty('--p', `${((n - 1) / (FEATURE_MAX - 1)) * 100}%`);
  };
  slider.addEventListener('input', () => { fm.n = +slider.value; store.save(); show(); });
  q('.fmon').onchange = (e) => { fm.on = e.target.checked; store.save(); sfx.click(); show(); };
  show();
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('.close')) { modal.remove(); onClose?.(); } });
  document.body.appendChild(modal);
}
