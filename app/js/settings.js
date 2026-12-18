// Settings: speed (1 to 100, for reels, win counts, bonuses and banners), fast spin, the screen look, lobby lights and motion, and sound.
import { store, SPEEDS } from './store.js';
import { setMuted, sfx } from './audio.js';

// Speed runs 1 to 100: 50 is normal (1×), 1 is a quarter speed and 100 is 4×, on a log scale so every step feels the same.
export const speedOf = (n) => (n <= 50 ? SPEEDS.min * (1 / SPEEDS.min) ** ((n - 1) / 49) : SPEEDS.max ** ((n - 50) / 50));
const toN = (v) => Math.round(v <= 1 ? 1 + (49 * Math.log(v / SPEEDS.min)) / Math.log(1 / SPEEDS.min) : 50 + (50 * Math.log(v)) / Math.log(SPEEDS.max));
export const speedN = () => store.settings.speedN ?? toN(store.settings.speed || 1);
const speedWord = (v) => (v <= 0.4 ? 'Very slow' : v < 0.85 ? 'Slow' : v <= 1.15 ? 'Normal' : v < 2.2 ? 'Fast' : v < 3.4 ? 'Turbo' : 'Super turbo');
export function setSpeedN(n) {
  n = Math.max(1, Math.min(100, Math.round(n)));
  store.settings.speedN = n;
  store.setSetting('speed', speedOf(n));
  for (const el of document.querySelectorAll('[data-speed-n]')) el.textContent = n;
}
// The slider, used in Settings and in the speed pop-up on a machine.
export const speedHTML = () => `<div class="speedrow">
      <span aria-hidden="true">🐢</span>
      <input type="range" class="speed" min="1" max="100" step="1" value="${speedN()}" aria-label="Speed, 1 to 100">
      <span aria-hidden="true">🐇</span>
    </div>
    <div class="speedval"><b></b> <span></span> <button class="sreset">Normal (50)</button></div>`;
export function bindSpeed(root) {
  const slider = root.querySelector('.speed');
  const show = () => {
    const n = +slider.value, v = speedOf(n);
    root.querySelector('.speedval b').textContent = n;
    root.querySelector('.speedval span').textContent = `${speedWord(v)} · ${v < 1 ? v.toFixed(2) : +v.toFixed(1)}×`;
    slider.style.setProperty('--p', `${((n - 1) / 99) * 100}%`);
  };
  slider.addEventListener('input', () => { setSpeedN(+slider.value); show(); });
  root.querySelector('.sreset').onclick = () => { slider.value = 50; setSpeedN(50); show(); };
  show();
}

export const applyLook = () => { document.documentElement.dataset.look = store.settings.look; };
// Lights and motion: the twinkling sign, chasing bulbs, spotlights and floating coins in the lobby.
export const applyMotion = () => { document.documentElement.dataset.motion = store.settings.motion === false ? 'off' : 'on'; };

export function openSettings(view) {
  const st = store.settings;
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="sheet settings">
    <header><span class="micon">⚙︎</span><div><h3>Settings</h3><p>Saved on this device for every machine.</p></div><button class="close" aria-label="Close">✕</button></header>
    <h4>Speed</h4>
    ${speedHTML()}
    <p class="note">From 1 to 100: how fast the reels spin, wins count up, and features play. Tapping the reels still skips ahead.</p>
    <h4>Fast spin</h4>
    <label class="toggle"><input type="checkbox" class="fastsp" ${st.fast ? 'checked' : ''}><span></span> Reels stop quickly with no slow build-up (also the ⚡ button on every machine)</label>
    <h4>Look</h4>
    <div class="looks">
      <button data-look="cabinet"><i class="lk lk-cab"></i><b>Pub cabinet</b><small>Lit-up topper, chrome frame and a button deck, like the real machines</small></button>
      <button data-look="modern"><i class="lk lk-mod"></i><b>Modern</b><small>Sleek glass panels and soft glow</small></button>
    </div>
    <h4>Lights &amp; motion</h4>
    <label class="toggle"><input type="checkbox" class="mot" ${store.settings.motion === false ? '' : 'checked'}><span></span> Twinkling lights, spotlights and moving coins in the lobby</label>
    <h4>Sound</h4>
    <label class="toggle"><input type="checkbox" class="snd" ${store.muted ? '' : 'checked'}><span></span> Sound effects</label>
  </div>`;
  const q = (s) => modal.querySelector(s);
  bindSpeed(modal);
  q('.fastsp').onchange = (e) => { store.setSetting('fast', e.target.checked); view?.showFast?.(); };
  const marks = () => modal.querySelectorAll('[data-look]').forEach((b) => b.classList.toggle('on', b.dataset.look === store.settings.look));
  modal.querySelectorAll('[data-look]').forEach((b) => (b.onclick = () => {
    store.setSetting('look', b.dataset.look);
    marks();
    if (view?.applyLook) view.applyLook(); else applyLook();
    sfx.click();
  }));
  q('.snd').onchange = (e) => {
    store.muted = !e.target.checked;
    setMuted(store.muted);
    const m = document.querySelector('.mute');
    if (m) m.textContent = m.classList.contains('pill') ? (store.muted ? 'Sound off' : 'Sound on') : (store.muted ? '🔇' : '🔊');
  };
  q('.mot').onchange = (e) => { store.setSetting('motion', e.target.checked); applyMotion(); };
  marks();
  const close = () => modal.remove();
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('.close')) close(); });
  document.body.appendChild(modal);
}
