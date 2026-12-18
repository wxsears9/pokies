// Buy a feature: pay a set number of bets to start a feature straight away. Prices come from tools/buyprice.mjs,
// so a bought feature pays back the same share as the machine does when you play for it.
import { fmt } from './store.js';
import { buyable, BUY_NAMES } from './engine/engine.js';
import PRICES from './engine/buyprices.js';
import { featureText } from './info.js';
import { sfx } from './audio.js';

export const buyOptions = (m) => buyable(m).filter((t) => PRICES[m.def.id]?.[t]).map((type) => ({ type, x: PRICES[m.def.id][type] }));

export function openBuy(v) {
  const m = v.m, d = m.def, bet = v.betCents;
  const opts = buyOptions(m);
  if (!opts.length) return;
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="sheet buysheet" style="--accent:${d.theme.accent};--accent2:${d.theme.accent2};--bg2:${d.theme.bg2}">
    <header><span class="micon">${d.icon}</span><div><h3>Buy a feature</h3><p>Start it now instead of waiting for it to land. Priced at your bet of ${fmt(bet)}.</p></div><button class="close" aria-label="Close">✕</button></header>
    <div class="buys">${opts.map((o) => {
      const cost = o.x * bet, short = v.wallet.balance < cost;
      return `<div class="buyopt">
        <h4>${BUY_NAMES[o.type]}</h4>
        <p>${featureText(m, m.byType[o.type])}</p>
        <button class="buygo" data-buy="${o.type}"${short ? ' disabled' : ''}><b>${fmt(cost)}</b><small>${short ? 'Not enough balance' : `Buy for ${o.x}× bet`}</small></button>
      </div>`;
    }).join('')}</div>
    <p class="note">A bought feature returns ${(d.rtp * 100).toFixed(1)}% on average, the same as playing this machine. Some pay back far more than they cost, and many pay less. Play money only.</p>
  </div>`;
  const close = () => modal.remove();
  modal.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b && !b.disabled) {
      const o = opts.find((x) => x.type === b.dataset.buy);
      close();
      sfx.click();
      v.spin({ type: o.type, x: o.x, name: BUY_NAMES[o.type] });
    } else if (e.target === modal || e.target.closest('.close')) close();
  });
  document.body.appendChild(modal);
}
