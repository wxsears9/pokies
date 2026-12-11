// Feature presentations. The engine has already decided every outcome; these replay it on screen.
// Each presenter adds its prizes to the WIN meter as they're revealed and returns the total in cents.
import { fmt, fmtShort } from './store.js';
import { sfx } from './audio.js';
import { symHTML, valLabel, JP_LABEL, orbHTML as orbArt } from './sym.js';

const BIG_JP = new Set(['major', 'maxi', 'grand']);

export async function presentFeature(v, f, ctx) {
  switch (f.type) {
    case 'freespins': return freeSpins(v, f, ctx);
    case 'holdspin': return holdSpin(v, f, ctx);
    case 'rush': return rush(v, f, ctx);
    case 'board': return board(v, f, ctx);
    case 'collect': return collect(v, f, ctx);
    case 'zone': return zone(v, f, ctx);
    case 'match3': return match3(v, f, ctx);
    case 'wheel': return wheel(v, f, ctx);
    default: return 0;
  }
}

const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const jpCents = (v, ctx, k) => v.money(ctx.jp[k]);

async function jackpotWin(v, ctx, k) {
  const c = jpCents(v, ctx, k);
  if (BIG_JP.has(k)) { sfx.jackpot(); await v.banner(`${JP_LABEL[k]} JACKPOT`, fmt(c), 3200, 'jackpot'); }
  else sfx.coin();
  await v.addWin(c, 700);
  return c;
}

// A grid laid over the reels, one cell per reel position (used by Hold & Spin and the Rampage).
function overlayGrid(v, cls) {
  const m = v.m;
  const lay = el('div', `ogrid ${cls}`);
  const cells = [];
  for (let c = 0; c < m.rows; c++) for (let r = 0; r < m.reels; r++) {
    const d = el('div', 'ocell');
    d.style.gridColumn = r + 1; d.style.gridRow = c + 1;
    lay.appendChild(d);
    cells[r * m.rows + c] = d;
  }
  v.reelsEl.appendChild(lay);
  return { lay, cell: (r, c) => cells[r * m.rows + c], cells };
}

const orbHTML = (v, v2, orb) => orbArt(v.m, v2, orb, v.betCents);
const starArt = (v) => `<svg class="art" viewBox="0 0 100 100"><use href="#a-${v.m.def.id}-star"/></svg>`;
const pop = (e) => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };

// ───────── Free games ─────────
async function freeSpins(v, fs, ctx) {
  const m = v.m;
  if (fs.cells) { v.markCells(fs.cells, 'trig'); sfx.trigger(); await v.wait(1000); v.clearMarks(); }
  let sub = '';
  if (fs.opt) sub = `Wilds ×${fs.opt.mults.join(' / ×')}`;
  else if (fs.mult > 1) sub = `All wins ×${fs.mult}`;
  else if (m.byType.freespins?.note) sub = m.byType.freespins.note;
  await v.banner(`${fs.count} FREE GAMES`, sub, 2200, 'fs');
  v.el.classList.add('free');
  let total = 0, played = 0;
  const bar = () => { v.fsbar.hidden = false; v.fsbar.innerHTML = `<span>FREE GAME <b>${played}</b> of <b>${played + (fs.spins[played - 1]?.left ?? fs.count)}</b></span>${sub ? `<span class="fsm">${sub}</span>` : ''}<span>WIN <b>${fmt(total)}</b></span>`; };
  for (const s of fs.spins) {
    played++;
    bar();
    await v.spinReels(s, { fast: true });
    if (s.spinMult && s.grid.some((col) => col.includes(m.wild))) v.say(`Wilds are ×${s.spinMult} this spin`);
    let w = await v.showWins(s, { fast: true });
    if (s.feats.length) { await v.wait(600); v.clearMarks(); }
    for (const f of s.feats) w += await presentFeature(v, f, ctx);
    total += w;
    bar();
    if (s.retrigger) {
      v.clearMarks();
      v.markCells(s.retrigCells, 'trig');
      sfx.trigger();
      await v.banner(`+${s.retrigger} FREE GAMES`, '', 1600, 'fs');
    }
    await v.wait(w ? 800 : 250);
    v.clearMarks();
  }
  v.el.classList.remove('free');
  v.fsbar.hidden = true;
  await v.banner('FREE GAMES WIN', fmt(total), 2400, 'total');
  return total;
}

// ───────── Hold & Spin (Link style) ─────────
async function holdSpin(v, f, ctx) {
  const m = v.m, orb = m.sym[m.byType.holdspin.sym].orb;
  v.markCells(f.start.map((s) => [s.r, s.c]), 'trig');
  sfx.trigger();
  await v.wait(1000);
  v.clearMarks();
  await v.banner('HOLD & SPIN', '3 respins · every new one resets them to 3', 2200);
  const g = overlayGrid(v, 'hs');
  const lock = new Map();
  for (const s of f.start) { lock.set(s.r * m.rows + s.c, s); g.cell(s.r, s.c).innerHTML = orbHTML(v, s.v, orb); g.cell(s.r, s.c).classList.add('locked'); }
  v.setCounter('RESPINS', 3, 3);
  let landed = lock.size;
  for (const st of f.steps) {
    const empties = g.cells.filter((_, i) => !lock.has(i));
    empties.forEach((e) => e.classList.add('spinning'));
    sfx.respin();
    await v.wait(750);
    empties.forEach((e) => e.classList.remove('spinning'));
    for (const a of st.add) {
      lock.set(a.r * m.rows + a.c, a);
      const e = g.cell(a.r, a.c);
      e.innerHTML = orbHTML(v, a.v, orb);
      e.classList.add('locked');
      pop(e);
      sfx.land(landed++ - 5);
      await v.wait(160);
    }
    v.setCounter('RESPINS', st.left, 3, st.add.length > 0);
    if (st.add.length) sfx.reset();
    await v.wait(st.add.length ? 450 : 300);
  }
  v.setCounter(null);
  if (f.grand) { sfx.jackpot(); await v.banner('FULL SCREEN!', 'GRAND JACKPOT', 2600, 'jackpot'); }
  // collect, reel by reel
  let total = 0, credit = 0;
  const order = [...lock.keys()].sort((a, b) => a - b);
  for (const i of order) {
    const s = lock.get(i), e = g.cell(s.r, s.c);
    e.classList.add('collect');
    if (s.v.u) { const c = v.money(s.v.u); credit += c; total += c; sfx.coin(); await v.addWin(c, 220); }
    else if (s.v.jp) total += await jackpotWin(v, ctx, s.v.jp);
    else if (s.v.x) { sfx.boost(); await v.wait(250); }
    await v.wait(60);
  }
  if (f.mult > 1 && credit) {
    const extra = credit * (f.mult - 1);
    await v.banner('GOLDEN KOI', `All coins ×${f.mult}`, 1800, 'fs');
    total += extra;
    await v.addWin(extra);
  }
  if (f.grand) total += await jackpotWin(v, ctx, 'grand');
  await v.banner('HOLD & SPIN WIN', fmt(total), 2400, 'total');
  g.lay.remove();
  return total;
}

// ───────── Rhino Rampage (collect on every new trigger) ─────────
async function rush(v, f, ctx) {
  const m = v.m, R = m.rows;
  v.markCells(f.start.map((s) => [s.r, s.c]), 'trig');
  sfx.stomp();
  await v.wait(900);
  v.clearMarks();
  await v.banner('RHINO RAMPAGE', 'Every new rhino collects every prize on screen', 2400);
  const g = overlayGrid(v, 'rush');
  const prizes = new Map();
  const prizeCents = (p) => (p.u ? v.money(p.u) : jpCents(v, ctx, p.jp));
  const sumOnScreen = () => [...prizes.values()].reduce((a, p) => a + prizeCents(p.v), 0);
  for (const s of f.start) {
    const e = g.cell(s.r, s.c);
    e.innerHTML = symHTML(m, m.byType.rush.sym, {});
    e.classList.add('locked');
  }
  await v.wait(500);
  for (const s of f.start) {
    prizes.set(s.r * R + s.c, s);
    const e = g.cell(s.r, s.c);
    e.innerHTML = orbHTML(v, s.v, 'prize');
    pop(e);
    sfx.land(0);
    await v.wait(120);
  }
  v.setCounter('SPINS', 3, 3);
  let total = 0;
  const collectAll = async (label) => {
    const c = sumOnScreen();
    for (const i of prizes.keys()) g.cells[i].classList.add('collect');
    v.say(`${label} ${fmt(c)}`);
    sfx.coin();
    total += c;
    await v.addWin(c, 900);
    await v.wait(300);
    for (const i of prizes.keys()) g.cells[i].classList.remove('collect');
  };
  for (const st of f.steps) {
    const empties = g.cells.filter((_, i) => !prizes.has(i));
    empties.forEach((e) => e.classList.add('spinning'));
    sfx.respin();
    await v.wait(700);
    empties.forEach((e) => e.classList.remove('spinning'));
    if (st.reveal.length) {
      for (const rv of st.reveal) {
        const e = g.cell(rv.r, rv.c);
        e.innerHTML = symHTML(m, m.byType.rush.sym, {});
        e.classList.add('locked', 'charge');
      }
      sfx.stomp();
      await v.wait(500);
      await collectAll('RAMPAGE! Collected');
      for (const rv of st.reveal) {
        prizes.set(rv.r * R + rv.c, rv);
        const e = g.cell(rv.r, rv.c);
        e.classList.remove('charge');
        e.innerHTML = orbHTML(v, rv.v, 'prize');
        pop(e);
        sfx.land(prizes.size - 5);
        await v.wait(120);
      }
      sfx.reset();
    }
    v.setCounter('SPINS', st.left, 3, st.reveal.length > 0);
    await v.wait(350);
  }
  v.setCounter(null);
  await collectAll('Final collect');
  for (const p of prizes.values()) if (p.v.jp && BIG_JP.has(p.v.jp)) { sfx.jackpot(); await v.banner(`${JP_LABEL[p.v.jp]} COLLECTED`, '', 1400, 'jackpot'); break; }
  if (f.grand) { sfx.jackpot(); await v.banner('FULL SCREEN!', '', 1800, 'jackpot'); total += await jackpotWin(v, ctx, 'grand'); }
  await v.banner('RAMPAGE WIN', fmt(total), 2400, 'total');
  g.lay.remove();
  return total;
}

// ───────── Star Board (Cosmic Collector) ─────────
async function board(v, f, ctx) {
  const m = v.m, sym = m.byType.board.sym;
  v.markCells(f.cells, 'trig');
  sfx.trigger();
  await v.wait(1000);
  v.clearMarks();
  if (f.mystery) await v.banner('COMET STRIKE!', 'The comet starts the Star Board', 1800, 'fs');
  await v.banner('STAR BOARD', 'Stars fill the board · boosters power up whole rows · fill all 12 for the Grand', 2600);
  const W = v.stage.clientWidth, H = v.stage.clientHeight;
  const s = Math.floor(Math.min(W / 9.9, H / 3.5));
  const lay = el('div', 'boardfx');
  lay.style.setProperty('--s', `${s}px`);
  lay.innerHTML = `<div class="bd-board">${[0, 1, 2].map((r) => `<div class="bd-row" data-r="${r}">${[0, 1, 2, 3].map(() => '<div class="bd-slot"></div>').join('')}<div class="bd-badge"><b>×1</b><span></span></div></div>`).join('')}</div>
    <div class="bd-spin">${[0, 1, 2].map((r) => `<div class="bd-srow">${[0, 1, 2, 3].map((c) => `<div class="bd-cell${c === 0 ? ' boost' : ''}"></div>`).join('')}</div>`).join('')}</div>`;
  v.stage.appendChild(lay);
  const rowsEl = [...lay.querySelectorAll('.bd-row')];
  const slot = (r, i) => rowsEl[r].children[i];
  const badge = (r) => rowsEl[r].querySelector('.bd-badge');
  const scell = (r, c) => lay.querySelectorAll('.bd-srow')[r].children[c];
  const slots = [[], [], []]; // cents per slot
  const jpStars = [];
  const rowJps = [[], [], []];
  const rowMult = [1, 1, 1];
  const place = async (r, val) => {
    if (val.jp) jpStars.push(val.jp);
    const c = val.u ? v.money(val.u) : 0;
    if (slots[r].length < 4) {
      slots[r].push(c);
      const e = slot(r, slots[r].length - 1);
      e.innerHTML = `${starArt(v)}<b>${valLabel(val, v.betCents)}</b>`;
      e.classList.add('full');
      pop(e);
      return true;
    }
    slots[r][3] += c;
    const e = slot(r, 3);
    e.querySelector('b').textContent = fmtShort(slots[r][3]);
    pop(e);
    return false;
  };
  for (const st of f.start) { await place(st.row, st.v); sfx.land(0); await v.wait(130); }
  v.setCounter('SPINS', 3, 3);
  for (const st of f.steps) {
    const all = lay.querySelectorAll('.bd-cell');
    all.forEach((e) => { e.innerHTML = ''; e.classList.add('spinning'); });
    sfx.respin();
    await v.wait(700);
    all.forEach((e) => e.classList.remove('spinning'));
    for (const b of st.boosts) {
      const e = scell(b.r, 0);
      e.innerHTML = `<b>${b.b.x ? `×${b.b.x}` : JP_LABEL[b.b.jp]}</b>`;
      pop(e);
      sfx.boost();
      await v.wait(250);
      if (b.b.x) rowMult[b.r] = b.m; else rowJps[b.r].push(b.b.jp);
      const bd = badge(b.r);
      bd.querySelector('b').textContent = `×${rowMult[b.r]}`;
      bd.querySelector('span').innerHTML = rowJps[b.r].map((j) => `<i class="jp-${j}">${JP_LABEL[j]}</i>`).join('');
      pop(bd);
    }
    for (const sr of st.stars) {
      const e = scell(sr.r, sr.c + 1);
      e.innerHTML = `${starArt(v)}<b>${valLabel(sr.v, v.betCents)}</b>`;
      pop(e);
      sfx.land(slots[sr.r].length);
      await v.wait(200);
      await place(sr.r, sr.v);
      await v.wait(120);
    }
    v.setCounter('SPINS', st.left, 3, st.stars.some((x) => x.filled));
    if (st.stars.some((x) => x.filled)) sfx.reset();
    await v.wait(400);
  }
  v.setCounter(null);
  const full = slots.every((r) => r.length === 4);
  if (full) { sfx.jackpot(); await v.banner('BOARD FULL!', 'GRAND JACKPOT', 2400, 'jackpot'); }
  let total = 0;
  for (let r = 0; r < 3; r++) {
    if (!slots[r].length) continue;
    rowsEl[r].classList.add('collect');
    const base = slots[r].reduce((a, b) => a + b, 0);
    const c = base * rowMult[r];
    v.say(rowMult[r] > 1 ? `Row ${r + 1}: ${fmt(base)} × ${rowMult[r]} = ${fmt(c)}` : `Row ${r + 1}: ${fmt(c)}`);
    sfx.coin();
    total += c;
    await v.addWin(c, 900);
    for (const j of rowJps[r]) total += await jackpotWin(v, ctx, j);
    await v.wait(300);
    rowsEl[r].classList.remove('collect');
  }
  for (const j of jpStars) total += await jackpotWin(v, ctx, j);
  if (full) total += await jackpotWin(v, ctx, 'grand');
  await v.banner('STAR BOARD WIN', fmt(total), 2400, 'total');
  lay.remove();
  return total;
}

// ───────── Kraken: collect coins in the base game ─────────
async function collect(v, f, ctx) {
  v.markCells([...f.collector, ...f.coins.map((c) => [c.r, c.c])], 'trig');
  sfx.stomp();
  v.say('The Kraken collects!');
  await v.wait(500);
  let total = 0;
  for (const co of f.coins) {
    const e = v.cellEl(co.r, co.c);
    e.classList.add('collect');
    if (co.v.u) { const c = v.money(co.v.u); total += c; sfx.coin(); await v.addWin(c, 250); }
    else total += await jackpotWin(v, ctx, co.v.jp);
    await v.wait(80);
  }
  v.say(`The Kraken collects ${fmt(total)}`);
  await v.wait(500);
  for (const e of v.reelsEl.querySelectorAll('.collect')) e.classList.remove('collect');
  v.clearMarks();
  return total;
}

// ───────── Kraken Cash Zone ─────────
async function zone(v, f, ctx) {
  const m = v.m, Z = 5;
  v.markCells(f.cells, 'trig');
  sfx.trigger();
  await v.wait(1000);
  v.clearMarks();
  await v.banner('CASH ZONE', 'Coins that land inside the zone are paid · emeralds grow it and add a spin', 2600);
  const W = v.stage.clientWidth, H = v.stage.clientHeight;
  const s = Math.floor(Math.min(W / 5.3, H / 5.25));
  const lay = el('div', 'zonefx');
  lay.style.setProperty('--s', `${s}px`);
  lay.innerHTML = `<div class="zgrid">${Array.from({ length: Z * Z }, () => '<div class="zcell"></div>').join('')}<div class="zone"><i>🐙</i></div></div>`;
  v.stage.appendChild(lay);
  const zEl = lay.querySelector('.zone');
  const cells = [...lay.querySelectorAll('.zcell')];
  const zc = (col, row) => cells[row * Z + col];
  const setZone = (z) => { zEl.style.width = zEl.style.height = `${z * s}px`; zEl.dataset.z = z; };
  setZone(f.startZ);
  let total = 0;
  v.setCounter('SPINS', 3, 9);
  for (const st of f.steps) {
    cells.forEach((e) => { e.innerHTML = ''; e.className = 'zcell spinning'; });
    sfx.respin();
    await v.wait(650);
    cells.forEach((e) => e.classList.remove('spinning'));
    for (const co of st.coins) { const e = zc(co.r, co.c); e.innerHTML = orbHTML(v, co.v, 'gold'); if (co.in) e.classList.add('in'); }
    for (const g of st.gems) { const e = zc(g.r, g.c); e.innerHTML = symHTML(m, m.byType.zone.gem, {}); pop(e); }
    if (st.coins.length) sfx.land(2);
    await v.wait(450);
    if (st.gems.length) {
      for (const g of st.gems) zc(g.r, g.c).classList.add('collect');
      sfx.gem();
      setZone(st.z);
      v.say(`Emerald! +${st.gems.length} spin${st.gems.length > 1 ? 's' : ''}${st.z > st.zBefore ? ' · the zone grows' : ''}`);
      await v.wait(600);
    }
    let paid = 0;
    for (const co of st.coins) {
      const e = zc(co.r, co.c);
      if (!co.in) { e.classList.add('miss'); continue; }
      e.classList.add('collect');
      const c = co.v.u ? v.money(co.v.u) : await jackpotWin(v, ctx, co.v.jp);
      if (co.v.u) { sfx.coin(); await v.addWin(c, 200); }
      paid += c;
    }
    total += paid;
    if (paid) v.say(`Zone pays ${fmt(paid)}`);
    v.setCounter('SPINS', st.left, 9, st.gems.length > 0);
    await v.wait(650);
  }
  v.setCounter(null);
  await v.banner('CASH ZONE WIN', fmt(total), 2400, 'total');
  lay.remove();
  return total;
}

// ───────── Match-3 jackpot pick ─────────
async function match3(v, f, ctx) {
  sfx.trigger();
  await v.banner('KRAKEN JACKPOT', 'Pick bubbles until three jackpots match', 2000, 'jackpot');
  const levels = ['grand', 'maxi', 'major', 'minor', 'mini'].filter((k) => v.m.byType.match3.levels.includes(k));
  const lay = el('div', 'm3fx');
  lay.innerHTML = `<div class="m3-ladder">${levels.map((k) => `<div class="m3-l jp-${k}" data-k="${k}"><b>${JP_LABEL[k]}</b><span>${fmt(jpCents(v, ctx, k))}</span><em><i></i><i></i><i></i></em></div>`).join('')}</div>
    <div class="m3-picks">${Array.from({ length: 12 }, (_, i) => `<button class="m3-b" data-i="${i}"><span>?</span></button>`).join('')}</div>
    <button class="m3-auto">Pick for me</button>`;
  lay.addEventListener('pointerdown', (e) => e.stopPropagation());
  v.stage.appendChild(lay);
  const counts = {};
  let k = 0;
  const reveal = (btn, lvl, dim = false) => {
    btn.disabled = true;
    btn.classList.add('open', `jp-${lvl}`);
    if (dim) btn.classList.add('dim');
    btn.innerHTML = `<b>${JP_LABEL[lvl]}</b>`;
    if (!dim) {
      counts[lvl] = (counts[lvl] || 0) + 1;
      const pips = lay.querySelector(`.m3-l[data-k="${lvl}"] em`).children;
      for (let i = 0; i < counts[lvl] && i < 3; i++) pips[i].classList.add('on');
    }
  };
  await new Promise((done) => {
    const pick = (btn) => {
      if (k >= f.seq.length || btn.disabled) return;
      sfx.land(k);
      reveal(btn, f.seq[k++]);
      if (k >= f.seq.length) { clearInterval(gone); done(); }
    };
    lay.querySelectorAll('.m3-b').forEach((b) => b.addEventListener('click', () => pick(b)));
    const auto = lay.querySelector('.m3-auto');
    auto.dataset.keyAction = '1';
    const gone = setInterval(() => { if (v.dead) { clearInterval(gone); while (k < f.seq.length) pick(lay.querySelector('.m3-b:not([disabled])')); } }, 200);
    auto.addEventListener('click', async () => {
      auto.disabled = true;
      delete auto.dataset.keyAction;
      while (k < f.seq.length) {
        const free = [...lay.querySelectorAll('.m3-b:not([disabled])')];
        pick(free[Math.floor(Math.random() * free.length)]);
        await v.wait(380);
      }
    });
  });
  lay.querySelector(`.m3-l[data-k="${f.prize}"]`).classList.add('won');
  await v.wait(500);
  let ri = 0;
  for (const b of lay.querySelectorAll('.m3-b:not([disabled])')) reveal(b, f.rest[ri++] || f.prize, true);
  const c = jpCents(v, ctx, f.prize);
  sfx.jackpot();
  await v.banner(`${JP_LABEL[f.prize]} JACKPOT`, fmt(c), 3000, 'jackpot');
  await v.addWin(c, 1200);
  lay.remove();
  return c;
}

// ───────── Wheel bonus ─────────
function wheelSVG(v, segs, ctx, D) {
  const N = segs.length, r = D / 2 - 6, cx = D / 2, cy = D / 2, a = 360 / N;
  const pt = (deg, rad) => [cx + rad * Math.sin((deg * Math.PI) / 180), cy - rad * Math.cos((deg * Math.PI) / 180)];
  const label = (s) => s.u != null ? fmtShort(v.money(s.u)) : s.jp ? JP_LABEL[s.jp] : s.fs ? `${s.fs} FREE` : s.up ? '▲ OUTER' : '';
  const colors = ['#ff2a6d', '#ffd400', '#05d9e8', '#a259ff', '#ff8c00', '#00e676'];
  let out = '';
  segs.forEach((s, i) => {
    const [x1, y1] = pt(i * a, r), [x2, y2] = pt((i + 1) * a, r);
    const fill = s.jp ? '#111' : s.up ? '#fff' : s.fs ? '#1a1a40' : colors[i % colors.length];
    const tc = s.jp ? '#ffd400' : s.up ? '#d1006b' : s.fs ? '#7ae7ff' : '#111';
    out += `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} Z" fill="${fill}" stroke="#0008" stroke-width="1.5"/>`;
    const mid = (i + 0.5) * a;
    out += `<text transform="rotate(${mid} ${cx} ${cy}) translate(${cx} ${cy - r * 0.6}) rotate(-90)" fill="${tc}" font-size="${Math.max(10, Math.min(r * 0.11, (r * 2 * Math.PI) / N / 3.2))}" text-anchor="middle" dominant-baseline="middle">${label(s)}</text>`;
  });
  return `<svg viewBox="0 0 ${D} ${D}" width="${D}" height="${D}"><g class="wrot" style="transform-origin:${cx}px ${cy}px">${out}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--frame)" stroke-width="5"/></g></svg>`;
}

function spinWheelTo(v, lay, segs, idx) {
  const g = lay.querySelector('.wrot');
  const N = segs.length, a = 360 / N;
  const target = 360 * 6 - (idx + 0.5 + (Math.random() - 0.5) * 0.6) * a;
  const dur = v.dead ? 1 : 5200 / v.pace;
  return new Promise((done) => {
    const t0 = performance.now();
    let lastSeg = -1;
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - p) ** 4;
      const ang = target * e;
      g.style.transform = `rotate(${ang}deg)`;
      const under = Math.floor((((360 - (ang % 360)) % 360) / a)) % N;
      if (under !== lastSeg) { lastSeg = under; sfx.wheel(); }
      if (p < 1) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
}

function waitTap(v, btn, autoMs = 15000) {
  return new Promise((done) => {
    btn.dataset.keyAction = '1';
    const t = setTimeout(go, autoMs);
    const gone = setInterval(() => { if (v.dead) go(); }, 200);
    function go() { clearTimeout(t); clearInterval(gone); delete btn.dataset.keyAction; btn.disabled = true; done(); }
    btn.addEventListener('click', go, { once: true });
  });
}

async function wheel(v, f, ctx) {
  const wf = v.m.byType.wheel;
  v.markCells(f.cells, 'trig');
  sfx.trigger();
  await v.wait(1100);
  v.clearMarks();
  await v.banner('WHEEL BONUS', 'Spin the wheel!', 1600, 'fs');
  const W = v.stage.clientWidth, H = v.stage.clientHeight;
  const D = Math.max(160, Math.floor(Math.min(W, H) * 0.95)); // the stage is 0×0 if you left mid-bonus
  const lay = el('div', 'wheelfx');
  lay.addEventListener('pointerdown', (e) => e.stopPropagation());
  const draw = (segs, outer) => {
    lay.innerHTML = `<div class="wh${outer ? ' outer' : ''}" style="width:${D}px;height:${D}px">${wheelSVG(v, segs, ctx, D)}<div class="wptr"></div><button class="whub">SPIN</button></div>`;
  };
  draw(wf.segs, false);
  v.stage.appendChild(lay);
  await waitTap(v, lay.querySelector('.whub'));
  await spinWheelTo(v, lay, wf.segs, f.idx);
  let total = 0;
  const award = async (s) => {
    if (s.u != null) { const c = v.money(s.u); sfx.win(5); await v.banner('WHEEL WIN', fmt(c), 2200, 'total'); await v.addWin(c); return c; }
    if (s.jp) return jackpotWin(v, ctx, s.jp);
    return 0;
  };
  lay.querySelector('.wh').classList.add('landed');
  await v.wait(700);
  if (f.outer) {
    sfx.trigger();
    await v.banner('OUTER WHEEL!', 'Bigger prizes', 1800, 'fs');
    draw(wf.outerSegs, true);
    await waitTap(v, lay.querySelector('.whub'));
    await spinWheelTo(v, lay, wf.outerSegs, f.outer.idx);
    lay.querySelector('.wh').classList.add('landed');
    await v.wait(700);
    total += await award(f.outer.seg);
    lay.remove();
  } else if (f.fs) {
    lay.remove();
    total += await freeSpins(v, f.fs, ctx);
  } else {
    total += await award(f.seg);
    lay.remove();
  }
  return total;
}

// ───────── Choose your free games (Lucky Panda) ─────────
export async function chooseOption(v, pending) {
  const opts = v.m.byType.freespins.choice;
  v.markCells(pending.cells, 'trig');
  sfx.trigger();
  await v.wait(1100);
  v.clearMarks();
  const lay = el('div', 'choosefx');
  lay.innerHTML = `<h3>Choose your free games</h3><div class="opts">${opts.map((o, i) => `<button data-i="${i}"><b>${o.spins}</b><small>FREE GAMES</small><span>Wild ×${o.mults.join(' / ×')}</span></button>`).join('')}</div>`;
  lay.addEventListener('pointerdown', (e) => e.stopPropagation());
  v.stage.appendChild(lay);
  const idx = await new Promise((done) => {
    const gone = setInterval(() => { if (v.dead) { clearInterval(gone); done(Math.floor(Math.random() * opts.length)); } }, 200);
    lay.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { clearInterval(gone); done(+b.dataset.i); }));
  });
  sfx.click();
  lay.remove();
  v.speed = 1;
  return idx;
}
