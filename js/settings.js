// Settings: spin speed (0.25× to 4×, for reels, win counts, bonuses and banners), the screen look, lobby lights and motion, and sound.
import { store, SPEEDS } from './store.js';
import { setMuted, sfx } from './audio.js';

// The slider runs on a log scale so 1× sits in the middle: 0 → 0.25×, 50 → 1×, 100 → 4×.
const toSpeed = (x) => {
  const v = SPEEDS.min * (SPEEDS.max / SPEEDS.min) ** (x / 100);
  return Math.abs(v - 1) < 0.06 ? 1 : Math.round(v * 20) / 20;
};
const toSlider = (v) => Math.round((100 * Math.log(v / SPEEDS.min)) / Math.log(SPEEDS.max / SPEEDS.min));
const speedWord = (v) => (v <= 0.4 ? 'Very slow' : v < 0.85 ? 'Slow' : v <= 1.15 ? 'Normal' : v < 2.2 ? 'Fast' : v < 3.4 ? 'Turbo' : 'Super turbo');

export const applyLook = () => { document.documentElement.dataset.look = store.settings.look; };
// Lights and motion: the twinkling sign, chasing bulbs, spotlights and floating coins in the lobby.
export const applyMotion = () => { document.documentElement.dataset.motion = store.settings.motion === false ? 'off' : 'on'; };

export function openSettings(view) {
  const st = store.settings;
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="sheet settings">
    <header><span class="micon">⚙︎</span><div><h3>Settings</h3><p>Saved on this device for every machine.</p></div><button class="close" aria-label="Close">✕</button></header>
    <h4>Spin speed</h4>
    <div class="speedrow">
      <span>🐢</span>
      <input type="range" class="speed" min="0" max="100" step="1" value="${toSlider(st.speed || 1)}" aria-label="Spin speed">
      <span>🐇</span>
    </div>
    <div class="speedval"><b></b> <span></span> <button class="sreset">Normal</button></div>
    <p class="note">Changes how fast the reels spin, wins count up, and bonuses play. Tapping the reels still skips ahead.</p>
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
  const slider = q('.speed');
  const show = () => {
    const v = toSpeed(+slider.value);
    q('.speedval b').textContent = `${+v.toFixed(2)}×`;
    q('.speedval span').textContent = speedWord(v);
    slider.style.setProperty('--p', `${slider.value}%`);
    return v;
  };
  slider.addEventListener('input', () => { store.setSetting('speed', show()); });
  q('.sreset').onclick = () => { slider.value = 50; store.setSetting('speed', show()); };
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
  show();
  marks();
  const close = () => modal.remove();
  modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('.close')) close(); });
  document.body.appendChild(modal);
}
