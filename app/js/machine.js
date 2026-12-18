// One machine on screen: reels, spinning, wins, bet and the controls.
import { getMachine, playSpin, resolveChoice, allFeatures, jackpotCtx, buySpin, featureSpin, buyable, TUNING } from './engine/engine.js';
import { cryptoRng } from './engine/rng.js';
import { store, fmt } from './store.js';
import { betOptions, normalise, fit, fits, totalCents, credits, CPL, denomLabel } from './bet.js';
import { buildSprite } from './art.js';
import { openSettings, speedHTML, bindSpeed, speedN } from './settings.js';
import { openBuy, buyOptions } from './buy.js';
import { sfx, unlock } from './audio.js';
import { symHTML, cellHTML, symText, JP_LABEL } from './sym.js';
import { presentFeature, chooseOption } from './features.js';
import { openInfo } from './info.js';
import { oddsText } from './feature.js';
import { runGamble, canGamble, pickKey } from './gamble.js';

const JP_ORDER = ['grand', 'maxi', 'major', 'minor', 'mini'];
const LINE_COLORS = ['#ffe14d', '#4dd2ff', '#ff5c8a', '#7dff7a', '#ff9f43', '#c58bff', '#ffffff', '#00f5d4', '#ff6bd6', '#a0ff4d'];

export class MachineView {
  constructor(id, app) {
    this.id = id;
    this.app = app;
    this.m = getMachine(id);
    this.ms = normalise(this.m.def, store.machine(id));
    this.wallet = store.wallet();
    this.opts = betOptions(this.m.def);
    this.rng = cryptoRng();
    this.speed = 1;
    this.busy = false;
    this.winShown = 0;
    this.anims = [];
    this.cycle = null;
    this.onKey = this.onKey.bind(this);
    this.onResize = () => this.layout();
  }

  get betCents() { return totalCents(this.m.def, this.ms); }
  get credits() { return credits(this.m.def, this.ms); }
  // value of 1 paytable credit, in units of the total bet (line games: 1/lines played)
  get unit() { const d = this.m.def; return d.pay.type === 'ways' ? this.m.unit : this.m.tune.pay / (this.ms.lines || d.pay.lines); }
  get betLabel() {
    const d = this.m.def, o = this.opts, c = this.ms.cpl;
    if (o.lines) return `${this.ms.lines} line${this.ms.lines > 1 ? 's' : ''} × ${c} credit${c > 1 ? 's' : ''} × ${denomLabel(this.ms.denom)}`;
    if (o.ways) return `${this.credits} credits × ${denomLabel(this.ms.denom)}`;
    return `${c} credit${c > 1 ? 's' : ''} × ${denomLabel(this.ms.denom)}${d.pay.lines > 1 ? ` on ${d.pay.lines} lines` : ''}`;
  }
  // speed from the settings slider (0.25× to 4×), times the temporary boost from tapping the reels
  get pace() { return store.settings.speed || 1; }
  money(u) { return Math.round(u * this.betCents); }
  wait(ms) { return new Promise((r) => setTimeout(r, ms / (this.speed * this.pace))); }

  // Jackpots at their real amounts for this bet (see jackpotCtx in the engine): jp in units of the bet for the
  // engine, cents for the display.
  jpCtx() { return jackpotCtx(this.m, this.ms.denom, this.betCents, this.wallet.jpc(this.id)); }
  spinCtx() { return { rng: this.rng, ...this.jpCtx(), lines: this.opts.lines ? this.ms.lines : undefined }; }

  // ───────── build ─────────
  mount(root) {
    const m = this.m, d = m.def, t = d.theme;
    const jps = JP_ORDER.filter((k) => d.jackpots[k]);
    root.innerHTML = `
      <div class="mach fam-${d.family} m-${d.id}${d.pay.type === 'classic' ? ' classic' : ''}${d.pay.lines === 1 ? ' oneline' : ''}" style="--bg1:${t.bg1};--bg2:${t.bg2};--accent:${t.accent};--accent2:${t.accent2};--frame:${t.frame};--reels:${d.reels};--rows:${d.rows}">
        <header class="mtop">
          <button class="back" aria-label="Back to lobby">‹</button>
          <div class="mtitle"><span class="micon">${d.icon}</span><span>${d.name} <small class="like">(like ${d.like})</small></span></div>
          <div class="credit${this.wallet.feature ? ' fm' : ''}"><small>${this.wallet.feature ? 'FEATURE MODE' : 'BALANCE'}</small><b class="bal"></b><small class="crd"></small></div>
          <button class="gear" aria-label="Settings">⚙︎</button>
        </header>
        ${jps.length ? `<div class="jpbar n${jps.length}">${jps.map((k) => `<div class="jp jp-${k}"><small>${JP_LABEL[k]}</small><b data-jp="${k}"></b></div>`).join('')}</div>` : ''}
        <div class="stage">
          <div class="marquee" hidden><span>${d.icon}</span><b>${d.name}</b></div>
          <div class="reels">${Array.from({ length: d.reels }, () => '<div class="reel"><div class="strip"></div></div>').join('')}
            <svg class="paylines" aria-hidden="true"></svg>
          </div>
          <div class="fsbar" hidden></div>
          <div class="counter" hidden></div>
        </div>
        <div class="msgbar">
          ${buyOptions(m).length ? '<button class="buyf" aria-label="Buy a feature">BUY<small>FEATURE</small></button>' : '<i></i>'}
          <span class="msg"></span>
          <div class="quick">
            <button class="fastb" aria-label="Fast spin" aria-pressed="false">⚡<small>FAST</small></button>
            <button class="spdb" aria-label="Speed"><small>SPEED</small><b data-speed-n>${speedN()}</b></button>
          </div>
        </div>
        ${this.deckHTML()}
        <div class="ctrls">
          <button class="ibtn info" aria-label="Paytable and rules">i</button>
          <div class="betbox">
            <button class="denom" aria-label="Change denomination"><small>DENOM</small><b class="denv"></b></button>
            <div class="betv"><small>BET</small><b class="betamt"></b><small class="betcr"></small></div>
          </div>
          <div class="winbox"><small>WIN</small><b class="winamt">$0.00</b><button class="gamble" hidden>GAMBLE</button></div>
          <button class="spin" aria-label="Spin"><span>SPIN</span></button>
        </div>
      </div>`;
    this.el = root.querySelector('.mach');
    const q = (s) => this.el.querySelector(s);
    this.stage = q('.stage');
    this.reelsEl = q('.reels');
    this.reelEls = [...this.el.querySelectorAll('.reel')];
    this.stripEls = this.reelEls.map((r) => r.firstElementChild);
    this.svg = q('.paylines');
    this.msgEl = q('.msg');
    this.winEl = q('.winamt');
    this.fsbar = q('.fsbar');
    this.counterEl = q('.counter');
    this.spinBtn = q('.spin');
    this.gBtn = q('.gamble');
    this.gBtn.onclick = () => this.gamble();

    q('.back').onclick = () => {
      if (this.gambling) { this.gambleTake?.(); location.hash = '#/'; }
      else if (!this.busy) location.hash = '#/';
      else this.say('Finish this spin first');
    };
    q('.info').onclick = () => { if (!this.busy) openInfo(this); };
    q('.gear').onclick = () => { if (!this.busy) openSettings(this); };
    q('.denom').onclick = () => this.denomPicker();
    q('.fastb').onclick = () => this.toggleFast();
    q('.spdb').onclick = () => this.speedPicker();
    const bf = q('.buyf');
    if (bf) bf.onclick = () => { if (!this.busy) openBuy(this); else this.say('Finish this spin first'); };
    this.showFast();
    for (const b of this.el.querySelectorAll('[data-lines]')) b.onclick = () => this.setBet({ lines: +b.dataset.lines });
    for (const b of this.el.querySelectorAll('[data-cpl]')) b.onclick = () => this.setBet({ cpl: +b.dataset.cpl });
    root.insertAdjacentHTML('afterbegin', buildSprite(m));
    this.spinBtn.onclick = () => this.spin();
    this.stage.addEventListener('pointerdown', () => { if (this.busy) { this.speed = 4; this.slam(); } });

    // starting screen: an ordinary random spin, with no wins counted
    const first = playSpin(m, this.spinCtx());
    this.cur = { grid: first.grid, vals: first.vals };
    this.layout();
    this.renderGrid(first.grid, first.vals);
    this.updateBet();
    this.updateBalance();
    const fm = this.wallet.feature;
    this.say(!fm ? d.tagline : buyable(m).length ? `Features: ${oddsText(fm)}, no stats` : 'No feature here, no stats');
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKey);
    // the stage size is only known after the browser lays the page out
    requestAnimationFrame(() => this.layout());
  }

  // Leaving mid-spin (browser back, closing the app): the spin finishes off-screen at once and is paid in full.
  destroy() {
    if (this.busy) { this.dead = true; this.speed = 1000; this.slam(); }
    this.stopCycle();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKey);
  }

  layout() {
    const d = this.m.def;
    const w = this.stage.clientWidth - 8, h = this.stage.clientHeight - 8;
    const cap = d.pay.type === 'classic' ? 190 : 150;
    const cell = Math.max(40, Math.floor(Math.min(w / d.reels, h / d.rows, cap)));
    this.cell = cell;
    this.el.style.setProperty('--cell', `${cell}px`);
    // tall phone screens: show the machine's name in the spare space above the reels
    const spare = (h - cell * d.rows) / 2;
    const mq = this.el.querySelector('.marquee');
    mq.hidden = spare < 70;
    mq.style.height = `${Math.max(0, spare - 6)}px`;
    this.svg.setAttribute('viewBox', `0 0 ${cell * d.reels} ${cell * d.rows}`);
    this.svg.setAttribute('width', cell * d.reels);
    this.svg.setAttribute('height', cell * d.rows);
  }

  onKey(e) {
    if (e.target.closest?.('input, textarea')) return;
    if (document.querySelector('.modal')) { if (e.key === 'Escape') document.querySelector('.modal')?.remove(); return; }
    if (this.gambling && !e.metaKey && !e.ctrlKey && pickKey(e.key)) { this.gamblePick?.(pickKey(e.key)); return; }
    if ((e.key === 'g' || e.key === 'G') && !this.busy) { this.gamble(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const waiting = this.el.querySelector('[data-key-action]');
      if (waiting) waiting.click(); else this.spin();
    } else if (e.key === 'ArrowUp' || e.key === '+' || e.key === '=') this.stepBet('cpl', 1);
    else if (e.key === 'ArrowDown' || e.key === '-') this.stepBet('cpl', -1);
    else if (e.key === 'ArrowRight') this.stepBet('lines', 1);
    else if (e.key === 'ArrowLeft') this.stepBet('lines', -1);
    else if ((e.key === 'd' || e.key === 'D') && !this.busy) this.stepBet('denom', 1, true);
    else if (e.key === ',' && !this.busy) openSettings(this);
    else if (e.key === 'Escape' && !this.busy) location.hash = '#/';
    else if (e.key === 'i' && !this.busy) openInfo(this);
    else if (e.key === 'f' || e.key === 'F') this.toggleFast();
    else if ((e.key === 'b' || e.key === 'B') && !this.busy) openBuy(this);
  }

  // ───────── display ─────────
  say(text) { this.msgEl.textContent = text; }
  updateBalance(cents = this.wallet.balance) {
    this.el.querySelector('.bal').textContent = fmt(cents);
    this.el.querySelector('.crd').textContent = `${Math.floor(cents / this.ms.denom).toLocaleString('en-AU')} credits`;
  }
  setWin(c) { this.winShown = c; this.winEl.textContent = fmt(c); }
  updateBet() {
    const q = (s) => this.el.querySelector(s);
    q('.betamt').textContent = fmt(this.betCents);
    q('.betcr').textContent = `${this.credits} credit${this.credits > 1 ? 's' : ''}`;
    q('.denv').textContent = denomLabel(this.ms.denom);
    for (const b of this.el.querySelectorAll('[data-lines]')) {
      const n = +b.dataset.lines;
      b.classList.toggle('on', n === this.ms.lines);
      b.disabled = !fits(this.m.def, this.ms, { lines: n, cpl: 1 });
    }
    for (const b of this.el.querySelectorAll('[data-cpl]')) {
      const c = +b.dataset.cpl;
      b.classList.toggle('on', c === this.ms.cpl);
      b.disabled = !fits(this.m.def, this.ms, { cpl: c, lines: this.opts.lines ? this.opts.lines[0] : this.ms.lines });
    }
    this.updateBalance();
    this.updateJackpots();
    if (!this.busy && this.cur) this.renderGrid(this.cur.grid, this.cur.vals, this.cur.wm, this.cur.spinMult);
  }
  updateJackpots() {
    const { cents } = this.jpCtx();
    for (const el of this.el.querySelectorAll('[data-jp]')) el.textContent = fmt(Math.round(cents[el.dataset.jp]));
  }
  // The bet deck: lines buttons (line games), bet buttons (credits per line, or a multiplier on ways games)
  deckHTML() {
    const o = this.opts;
    const lines = o.lines ? `<div class="drow drow-l"><span class="dlabel">PLAY</span>${o.lines.map((n) => `<button data-lines="${n}"><b>${n}</b><small>${n > 1 ? 'LINES' : 'LINE'}</small></button>`).join('')}</div>` : '';
    const lab = o.lines ? 'BET / LINE' : o.ways ? 'BET' : 'CREDITS';
    const bets = `<div class="drow drow-c"><span class="dlabel">${lab}</span>${o.cpl.map((c) => `<button data-cpl="${c}"><b>${o.ways ? '×' + c : c}</b><small>${o.ways ? `${o.base * c} CR` : c > 1 ? 'CREDITS' : 'CREDIT'}</small></button>`).join('')}</div>`;
    return `<div class="deck${o.lines ? ' two' : ''}">${lines}${bets}</div>`;
  }
  setBet(change, keep) {
    if (this.busy) return;
    this.offerGamble(0);
    const d = this.m.def;
    Object.assign(this.ms, change);
    fit(d, this.ms, keep || (change.lines ? 'lines' : change.cpl ? 'cpl' : null));
    sfx.click();
    store.save();
    this.updateBet();
    if (change.lines) this.drawActiveLines();
    this.say(`Bet ${fmt(this.betCents)}: ${this.betLabel}`);
  }
  stepBet(what, dir, wrap) {
    if (this.busy) return;
    const list = what === 'denom' ? this.opts.denoms : what === 'cpl' ? CPL : this.opts.lines;
    if (!list) return;
    let i = list.indexOf(this.ms[what]) + dir;
    if (wrap) i = (i + list.length) % list.length;
    if (i < 0 || i >= list.length) return;
    const change = { [what]: list[i] };
    if (what !== 'denom' && !fits(this.m.def, this.ms, change)) return;
    this.setBet(change, what);
  }
  denomPicker() {
    if (this.busy) return;
    const old = this.el.querySelector('.denoms');
    if (old) { old.remove(); return; }
    const pop = document.createElement('div');
    pop.className = 'denoms';
    pop.innerHTML = `<small>DENOMINATION · 1 credit =</small><div>${this.opts.denoms.map((c) => `<button data-d="${c}" class="${c === this.ms.denom ? 'on' : ''}">${denomLabel(c)}</button>`).join('')}</div>`;
    this.el.appendChild(pop);
    pop.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (b) this.setBet({ denom: +b.dataset.d }, 'denom');
      pop.remove();
    });
    setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!pop.contains(e.target) && !e.target.closest('.denom')) pop.remove(); document.removeEventListener('pointerdown', off); }), 0);
  }
  // Fast spin: reels stop quickly, with no slow build-up when a feature is close, and wins count up quickly.
  get fast() { return !!store.settings.fast; }
  toggleFast() {
    store.setSetting('fast', !this.fast);
    sfx.click();
    this.showFast();
    this.say(this.fast ? 'Fast spin on' : 'Fast spin off');
  }
  showFast() {
    const b = this.el.querySelector('.fastb');
    b.classList.toggle('on', this.fast);
    b.setAttribute('aria-pressed', String(this.fast));
  }
  // The speed slider (1 to 100) in a pop-up above the controls; it can be changed mid-spin.
  speedPicker() {
    const old = this.el.querySelector('.speedpop');
    if (old) { old.remove(); return; }
    const pop = document.createElement('div');
    pop.className = 'speedpop';
    pop.innerHTML = `<small>SPEED · reels, wins and features</small>${speedHTML()}`;
    this.el.appendChild(pop);
    bindSpeed(pop);
    setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!pop.contains(e.target) && !e.target.closest('.spdb')) { pop.remove(); document.removeEventListener('pointerdown', off); } }), 0);
  }
  // Briefly show which lines are being played after changing them, like the line numbers on a real machine.
  drawActiveLines() {
    if (!this.opts.lines || this.busy || !this.cell) return;
    clearTimeout(this.lineFlash);
    this.svg.innerHTML = '';
    for (let i = 0; i < this.ms.lines; i++) this.drawLine(i, true);
    this.lineFlash = setTimeout(() => { if (!this.busy) this.svg.innerHTML = ''; }, 900);
  }
  applyLook() { document.documentElement.dataset.look = store.settings.look; requestAnimationFrame(() => this.layout()); }

  cellOpts(r, c, id, vals, wm, spinMult) {
    return { v: vals?.[r]?.[c], bet: this.betCents, wm: wm?.[r]?.[c] || (id === this.m.wild ? spinMult : 0) };
  }
  renderGrid(grid, vals, wm, spinMult) {
    this.cur = { grid, vals, wm, spinMult };
    grid.forEach((col, r) => {
      this.stripEls[r].innerHTML = col.map((id, c) => cellHTML(this.m, id, this.cellOpts(r, c, id, vals, wm, spinMult))).join('');
    });
  }
  cellEl(r, c) { return this.stripEls[r].children[c]; }

  markCells(cells, cls = 'win') {
    this.reelsEl.classList.add('dim');
    for (const [r, c] of cells) this.cellEl(r, c)?.classList.add(cls);
  }
  clearMarks() {
    this.reelsEl.classList.remove('dim');
    for (const el of this.reelsEl.querySelectorAll('.cell.win, .cell.trig')) el.classList.remove('win', 'trig');
    this.svg.innerHTML = '';
  }
  drawLine(li, faint) {
    const line = this.m.lines?.[li];
    if (!line || this.m.def.pay.type === 'ways') return;
    const s = this.cell;
    const pts = line.map((row, r) => `${(r + 0.5) * s},${(row + 0.5) * s}`);
    pts.unshift(`2,${(line[0] + 0.5) * s}`);
    pts.push(`${line.length * s - 2},${(line[line.length - 1] + 0.5) * s}`);
    const col = LINE_COLORS[li % LINE_COLORS.length];
    this.svg.insertAdjacentHTML('beforeend', `<polyline points="${pts.join(' ')}" stroke="${col}"${faint ? ' class="faint"' : ''} />`);
  }

  // ───────── reels ─────────
  anticipation(grid) {
    const m = this.m, R = m.reels;
    const watch = [];
    if (m.byType.freespins) watch.push({ sym: m.byType.freespins.sym, need: 3 });
    if (m.byType.wheel?.trigger.count) watch.push({ sym: m.byType.wheel.trigger.sym, need: m.byType.wheel.trigger.count });
    for (const t of ['holdspin', 'rush', 'board']) if (m.byType[t]) watch.push({ sym: m.byType[t].sym, need: m.byType[t].trigger - 1 });
    const out = Array(R).fill(false);
    for (const w of watch) {
      let cnt = 0;
      for (let r = 0; r < R - 1; r++) {
        cnt += grid[r].filter((s) => s === w.sym).length;
        if (cnt >= w.need - 1 && cnt < 15) {
          for (let k = r + 1; k < R; k++) if (m.strips.base[k].includes(w.sym)) out[k] = true;
          break;
        }
      }
    }
    if (m.byType.zone && grid[0].includes(m.byType.zone.collector)) for (let k = 1; k < R; k++) if (m.strips.base[k].includes(m.byType.zone.gem)) out[k] = true;
    return out;
  }

  spinReels(res, { fast = false } = {}) {
    const m = this.m, rows = m.rows, s = this.cell;
    if (this.dead) { this.cur = { grid: res.grid, vals: res.vals, wm: res.wm, spinMult: res.spinMult }; return Promise.resolve(); }
    const antic = fast ? Array(m.reels).fill(false) : this.anticipation(res.grid);
    const p = this.pace, base = (fast ? 380 : 620) / p, step = (fast ? 120 : 190) / p, extraMs = 950 / Math.sqrt(p);
    let extra = 0, anticSound = false;
    const proms = [];
    this.anims = [];
    for (let r = 0; r < m.reels; r++) {
      if (antic[r]) extra += extraMs;
      const dur = base + r * step + extra;
      const fillN = Math.max(6, Math.round(dur / 42));
      const strip = m.strips.base[r];
      const start = Math.floor(Math.random() * strip.length);
      const fill = Array.from({ length: fillN }, (_, i) => strip[(start + i) % strip.length]);
      const prev = this.cur.grid[r];
      const html = res.grid[r].map((id, c) => cellHTML(m, id, this.cellOpts(r, c, id, res.vals, res.wm, res.spinMult)))
        .concat(fill.map((id) => cellHTML(m, id, { bet: this.betCents, v: m.sym[id].valued ? { u: [0.5, 1, 2, 3][Math.floor(Math.random() * 4)] * (m.tune.feat || 1) } : null })))
        .concat(prev.map((id, c) => cellHTML(m, id, this.cellOpts(r, c, id, this.cur.vals, this.cur.wm, this.cur.spinMult))));
      const el = this.stripEls[r];
      el.innerHTML = html.join('');
      el.classList.add('moving');
      const from = -(fillN + rows) * s;
      const anim = el.animate([
        { transform: `translateY(${from}px)`, easing: 'cubic-bezier(.35,.05,.5,1)' },
        { transform: `translateY(${s * 0.14}px)`, offset: 0.93, easing: 'ease-in-out' },
        { transform: 'translateY(0px)' },
      ], { duration: dur, fill: 'forwards' });
      this.anims.push(anim);
      if (antic[r]) {
        const reel = this.reelEls[r];
        const t = setTimeout(() => { reel.classList.add('antic'); if (!anticSound) { anticSound = true; sfx.antic(); } }, Math.max(0, dur - extraMs));
        anim.finished.finally(() => clearTimeout(t));
      }
      proms.push(anim.finished.catch(() => {}).then(() => {
        el.classList.remove('moving');
        el.innerHTML = html.slice(0, rows).join('');
        anim.cancel();
        this.reelEls[r].classList.remove('antic');
        sfx.stop();
      }));
    }
    this.cur = { grid: res.grid, vals: res.vals, wm: res.wm, spinMult: res.spinMult };
    return Promise.all(proms);
  }

  slam() { for (const a of this.anims) if (a.playState === 'running') a.finish(); }

  // ───────── wins ─────────
  describe(item) {
    const { w, c } = item, m = this.m;
    if (w.kind === 'scatter') return `${w.count}× ${symText(m, w.sym)} scatter pays ${fmt(c)}`;
    if (w.kind === 'ways') return `${w.count}× ${symText(m, w.sym)} · ${w.ways} way${w.ways > 1 ? 's' : ''} · ${fmt(c)}`;
    if (w.rule) {
      const r = w.rule;
      const what = r.all ? (r.all.length > 1 ? 'Any bars' : `3× ${symText(m, r.all[0])}`) : `${r.count}× ${symText(m, r.of[0])}`;
      return `${m.lines.length > 1 ? `Line ${w.line + 1} · ` : ''}${what} · ${fmt(c)}`;
    }
    return `Line ${w.line + 1} · ${w.count}× ${symText(m, w.sym)}${w.wm > 1 ? ` (wild ×${w.wm})` : ''} · ${fmt(c)}`;
  }

  async showWins(res, { fast = false } = {}) {
    if (!res.wins.length) return 0;
    const items = res.wins.map((w) => ({ w, c: this.money(w.amt) }));
    const total = items.reduce((a, b) => a + b.c, 0);
    this.markCells(items.flatMap((i) => i.w.cells));
    for (const i of items) if (i.w.kind === 'line') this.drawLine(i.w.line);
    const x = total / this.betCents;
    sfx.win(x >= 10 ? 4 : x >= 3 ? 3 : x >= 1 ? 2 : 1);
    this.say(items.length === 1 ? this.describe(items[0]) : `${items.length} wins · ${fmt(total)}`);
    await this.addWin(total, fast ? 400 : null);
    this.lastWins = items;
    return total;
  }

  // rolls the WIN meter up by `cents`
  addWin(cents, maxMs = null) {
    if (!cents) return Promise.resolve();
    const from = this.winShown, to = from + cents;
    const x = cents / this.betCents;
    let dur = Math.min(2600, 250 + 450 * Math.log2(1 + x));
    if (maxMs) dur = Math.min(dur, maxMs);
    dur /= this.speed * this.pace;
    return new Promise((done) => {
      const t0 = performance.now();
      let lastTick = 0;
      const frame = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        this.winShown = Math.round(from + (to - from) * p);
        this.winEl.textContent = fmt(this.winShown);
        if (now - lastTick > 70 && p < 1) { sfx.tick(); lastTick = now; }
        if (p < 1 && this.speed < 4) requestAnimationFrame(frame);
        else { this.setWin(to); done(); }
      };
      requestAnimationFrame(frame);
    });
  }

  startCycle(items) {
    this.stopCycle();
    if (!items?.length) return;
    let i = 0;
    const show = () => {
      this.clearMarks();
      const it = items[i % items.length];
      this.markCells(it.w.cells);
      if (it.w.kind === 'line') this.drawLine(it.w.line);
      this.say(this.describe(it));
      i++;
    };
    if (items.length > 1) { show(); this.cycle = setInterval(show, 1500); }
  }
  stopCycle() { clearInterval(this.cycle); this.cycle = null; }

  // ───────── overlays used by features ─────────
  banner(title, sub = '', ms = 1800, cls = '') {
    if (this.dead) return Promise.resolve();
    return new Promise((done) => {
      const b = document.createElement('div');
      b.className = `banner ${cls}`;
      b.innerHTML = `<div class="bn-in"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
      this.stage.appendChild(b);
      let closed = false;
      const close = () => { if (closed) return; closed = true; b.classList.add('out'); setTimeout(() => b.remove(), 250); done(); };
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); close(); });
      setTimeout(close, ms / (Math.min(this.speed, 2) * this.pace));
    });
  }
  setCounter(label, n, max = 3, reset = false) {
    const el = this.counterEl;
    if (n == null) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<small>${label}</small>${max <= 5 ? Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') : `<b>${n}</b>`}`;
    if (reset) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }

  async bigWin(cents) {
    if (this.dead) return;
    const x = cents / this.betCents;
    const label = x >= 100 ? 'EPIC WIN' : x >= 50 ? 'MEGA WIN' : x >= 25 ? 'SUPER WIN' : 'BIG WIN';
    const o = document.createElement('div');
    o.className = 'bigwin';
    o.innerHTML = `<div class="coins">${Array.from({ length: 18 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 0.17) % 1.4}s;animation-duration:${1.4 + (i % 5) * 0.25}s">🪙</i>`).join('')}</div>
      <div class="bw-in"><h2>${label}</h2><b>$0.00</b><small>${x.toFixed(0)}× your bet</small></div>`;
    this.el.appendChild(o);
    sfx.big();
    const amt = o.querySelector('b');
    const dur = Math.min(5000, 1500 + x * 25) / this.pace;
    await new Promise((done) => {
      const t0 = performance.now();
      let skip = false, last = 0;
      o.addEventListener('pointerdown', () => { skip = true; });
      const frame = (now) => {
        const p = skip ? 1 : Math.min(1, (now - t0) / dur);
        amt.textContent = fmt(Math.round(cents * (1 - (1 - p) ** 2)));
        if (now - last > 90 && p < 1) { sfx.tick(); last = now; }
        if (p < 1) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
    sfx.win(5);
    await new Promise((r) => { const t = setTimeout(r, 1600 / this.pace); o.addEventListener('pointerdown', () => { clearTimeout(t); r(); }); });
    o.classList.add('out');
    setTimeout(() => o.remove(), 300);
  }

  // ───────── the spin ─────────
  // buy: a bought feature from the buy screen ({ type, x: price in bets, name }), or nothing for an ordinary spin
  async spin(buy = null) {
    unlock();
    if (this.gambling) { this.gambleTake?.(); return; }
    if (this.busy) { if (!buy) { this.speed = 4; this.slam(); } return; }
    const bet = this.betCents;
    const cost = buy ? buy.x * bet : bet;
    if (this.wallet.balance < cost) {
      this.say('Not enough balance for this bet. Lower the bet, or top up from the lobby.');
      this.el.querySelector('.credit').classList.add('flash');
      setTimeout(() => this.el.querySelector('.credit').classList.remove('flash'), 1200);
      return;
    }
    this.busy = true;
    this.speed = 1;
    this.el.classList.add('busy');
    this.offerGamble(0);
    this.stopCycle();
    this.clearMarks();
    const d = this.m.def;

    this.wallet.balance -= cost;
    const st = this.wallet.stat(this.id);
    st.spins++; st.bet += cost; st.last = Date.now();
    if (buy) st.buys = (st.buys || 0) + 1;
    // progressive jackpots grow by a small share of every bet (rate × the bet)
    const jpc = this.wallet.jpc(this.id);
    for (const [k, j] of Object.entries(d.jackpots)) if (j.rate) jpc[k] = (jpc[k] ?? j.usd * 100) + j.rate * cost;
    store.save();
    this.updateBalance();
    this.setWin(0);
    this.say(buy ? `${buy.name} bought for ${fmt(cost)}. Good luck!` : 'Good luck!');
    sfx.spin();

    const ctx = this.spinCtx();
    const fm = this.wallet.feature;
    let res = buy ? buySpin(this.m, ctx, buy.type) : fm ? featureSpin(this.m, ctx, fm) : playSpin(this.m, ctx);
    // Testing aid on this computer's preview only: ?force=holdspin keeps spinning until that feature comes up.
    const want = !buy && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('force');
    for (let i = 0; want && i < 300000; i++) {
      if (want === 'choice' ? res.pending : want === 'grand' ? res.jps.includes('grand') : allFeatures(res).some((f) => f.type === want || f.type + ':' + (f.outer ? 'outer' : f.fs ? 'fs' : '') === want)) break;
      res = playSpin(this.m, ctx);
    }
    await this.spinReels(res, { fast: this.fast });

    let won = await this.showWins(res, { fast: this.fast });
    const feats = [...res.feats];
    if (feats.length || res.pending) {
      await this.wait(res.wins.length ? 900 : 300);
      this.clearMarks();
    }
    for (const f of res.feats) won += await presentFeature(this, f, ctx);
    let extraFs = null;
    if (res.pending) {
      const idx = await chooseOption(this, res.pending);
      extraFs = resolveChoice(this.m, ctx, res.pending, idx);
      won += await presentFeature(this, extraFs, ctx);
    }
    if (feats.length || extraFs) {
      this.clearMarks();
      this.renderGrid(res.grid, res.vals);
      this.setCounter(null);
    }

    // settle up
    const jpsWon = [...res.jps, ...(extraFs?.jps || [])];
    for (const k of jpsWon) if (d.jackpots[k]?.rate) jpc[k] = d.jackpots[k].usd * 100;
    const featCount = allFeatures(res).length + (extraFs ? 1 + allFeatures({ feats: extraFs.spins.flatMap((s) => s.feats) }).length : 0);
    this.wallet.balance += won;
    st.won += won;
    st.best = Math.max(st.best, won);
    st.feats += featCount;
    st.jackpots += jpsWon.length;
    store.save();
    this.setWin(won);
    this.updateJackpots();
    if (won >= Math.max(10 * bet, cost)) await this.bigWin(won);
    this.updateBalance();
    if (won && !feats.length && !extraFs) this.startCycle(this.lastWins);
    else if (won) this.say(`You won ${fmt(won)}`);
    else if (!res.wins.length) this.say(d.tagline);
    this.busy = false;
    this.speed = 1;
    this.el.classList.remove('busy');
    if (this.dead && !location.hash.startsWith('#/m/')) this.app.render();
    else if (canGamble(won)) this.offerGamble(won);
  }

  // ───────── gamble ─────────
  offerGamble(cents) {
    this.gOffer = cents;
    this.gBtn.hidden = !cents;
  }
  async gamble() {
    const cents = this.gOffer;
    if (!cents || this.busy) return;
    unlock();
    this.offerGamble(0);
    this.stopCycle();
    this.clearMarks();
    this.busy = true;
    this.gambling = true;
    this.el.classList.add('gambling');
    this.say('Red or black doubles it. A suit pays 4×.');
    const final = await runGamble(this, cents);
    this.gambling = false;
    this.busy = false;
    this.speed = 1;
    this.el.classList.remove('gambling');
    if (this.dead) return;
    this.setWin(final);
    this.updateBalance();
    this.say(final ? `You took ${fmt(final)}` : 'The gamble lost. Good luck on the next spin!');
  }
}
