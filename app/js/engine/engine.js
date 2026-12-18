// Game engine: pure functions, shared by the app and by the simulator (tools/simulate.mjs).
// Every amount the engine returns is in "units" = multiples of the total bet. The app turns units into dollars.
// A spin's whole outcome (including any feature) is decided up front, like a real machine; the app replays it.

import { MACHINES, FAMILIES } from './machines.js';
import TUNING from './tuning.js';
import { seededRng, hashSeed } from './rng.js';

export { MACHINES, FAMILIES, TUNING };

// ───────── helpers ─────────
export function wtab(pairs) {
  const items = [], cum = [];
  let total = 0;
  for (const [it, w] of pairs) { if (!(w > 0)) continue; total += w; items.push(it); cum.push(total); }
  return { items, cum, total };
}
export function wpick(rng, tab) {
  const x = rng.r() * tab.total;
  let lo = 0, hi = tab.cum.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (x < tab.cum[mid]) hi = mid; else lo = mid + 1; }
  return tab.items[lo];
}
function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = rng.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Rounds scaled prize values to tidy steps, so orbs and wheel segments show neat amounts.
export function niceUnits(x) {
  const steps = [[1, 0.05], [3, 0.1], [10, 0.25], [30, 1], [100, 5], [500, 10], [Infinity, 50]];
  for (const [lim, st] of steps) if (x < lim) return Math.max(st, Math.round(x / st) * st);
  return x;
}
// ───────── jackpots at real amounts ─────────
// Like the link games in Australian pubs: MINI and MINOR are a set number of credits, so they follow the
// denomination (1c: $10 and $50, 2c: $20 and $100). MAJOR, MAXI and GRAND are dollar amounts that don't change
// with the bet (MAJOR and GRAND grow). Each machine was tuned with jackpots worth `seed` × the bet; at any other
// bet, a jackpot that is worth more than that (in multiples of the bet) is rarer by the same factor, and one worth
// less is likelier. So a bigger bet per line wins jackpots more often (as Mo' Mummy's help screens say), and the
// return to player stays the same whatever the bet.
//   jp: each jackpot now, in units of the bet. jr: how much likelier it is than at the tuned reference.
export function jackpotCtx(m, denom, betCents, meters = {}) {
  const jp = {}, jr = {}, ju = {}, cents = {}, reset = {}, seed = {};
  for (const [k, j] of Object.entries(m.def.jackpots)) {
    seed[k] = j.seed;
    const base = j.cr ? j.cr * denom : j.usd * 100;
    const now = j.rate ? Math.max(base, meters[k] ?? base) : base;
    cents[k] = now; reset[k] = base; jp[k] = now / betCents; ju[k] = base / betCents; jr[k] = j.seed / ju[k];
  }
  return { jp, jr, ju, seed, cents, reset, jrKey: Object.values(jr).map((x) => x.toPrecision(6)).join(',') };
}

// A prize table with its jackpots made likelier or rarer, keeping the table's average prize exactly as tuned.
// Each jackpot's chance is scaled by jr, so on average it pays what it was tuned to pay (a small jackpot on a big
// bet is made at most twice as likely, and pays a little less). The total chance stays the same: weight moves
// between the jackpots and the cash prizes, and any difference in the average is evened out by moving weight between
// the cheaper and the dearer cash prizes. Anything else in the table (free games, the outer wheel, a ×2) keeps its
// chance. With plain, jackpots are scaled by jr alone and the table reports how much its total weight changed (.scale),
// for draws the caller can make likelier instead (board boosters, the Kraken Jackpot).
const JR_MAX = 2;
const jtabCache = new WeakMap();
export function jtab(ctx, tab, jpOf = (it) => it?.jp, valOf = (it) => it?.u, plain = false) {
  const jr = ctx.jr;
  if (!jr) return tab;
  let byTab = jtabCache.get(tab);
  if (!byTab) jtabCache.set(tab, (byTab = new Map()));
  const key = ctx.jrKey + (plain ? 'p' : '');
  if (byTab.has(key)) return byTab.get(key);
  const ws = tab.items.map((_, i) => tab.cum[i] - (i ? tab.cum[i - 1] : 0));
  const isJp = (it) => { const k = jpOf(it); return k && jr[k] != null ? k : null; };
  const nw = ws.slice();
  let dW = 0, dE = 0; // jackpot weight added, and the average's shortfall (× total weight)
  tab.items.forEach((it, i) => {
    const k = isJp(it);
    if (!k) return;
    const r = plain ? jr[k] : Math.min(JR_MAX, jr[k]);
    nw[i] = ws[i] * r;
    dW += nw[i] - ws[i];
    dE += ws[i] * ctx.seed[k] - nw[i] * ctx.ju[k];
  });
  if (!plain && (dW || dE)) {
    // cash prizes, cheapest first; split into a cheaper and a dearer half and find how much each must change
    const cash = tab.items.map((it, i) => ({ i, v: isJp(it) ? null : valOf(it) })).filter((c) => c.v != null).sort((x, y) => x.v - y.v);
    const solve = (lo, hi) => {
      const g = (set) => { let w = 0, c = 0; for (const x of set) { w += ws[x.i]; c += ws[x.i] * x.v; } return { w, v: w ? c / w : 0 }; };
      const L = g(lo), H = g(hi);
      if (!L.w || !H.w || H.v <= L.v) return false;
      const dH = (dE + dW * L.v) / (H.v - L.v), dL = -dW - dH;
      if (L.w + dL < 0 || H.w + dH < 0) return false;
      for (const x of lo) nw[x.i] = ws[x.i] * (1 + dL / L.w);
      for (const x of hi) nw[x.i] = ws[x.i] * (1 + dH / H.w);
      return true;
    };
    const half = Math.ceil(cash.length / 2);
    if (cash.length < 2 || !(solve(cash.slice(0, half), cash.slice(half)) || solve(cash.slice(0, 1), cash.slice(-1)) || solve(cash.slice(0, -1), cash.slice(-1)) || solve(cash.slice(0, 1), cash.slice(1)))) {
      // can't balance with cash: fall back to plain scaling
      tab.items.forEach((it, i) => { const k = isJp(it); nw[i] = k ? ws[i] * jr[k] : ws[i]; });
    }
  }
  const out = wtab(tab.items.map((it, i) => [it, nw[i]]));
  out.scale = out.total / tab.total;
  byTab.set(key, out);
  return out;
}
// The chance of filling the last spot (and winning the GRAND) follows the GRAND's size in the same way.
const grandGate = (ctx) => ctx.jr?.grand ?? 1;

const addComp = (a, b) => { a.pay += b.pay; a.feat += b.feat; a.jp += b.jp; };
const zeroComp = () => ({ pay: 0, feat: 0, jp: 0 });

// ───────── paylines ─────────
export function makeLines(rows, reels, n) {
  if (reels === 3 && rows === 3) return [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]].slice(0, n);
  const all = [];
  const rec = (p) => {
    if (p.length === reels) { all.push(p.slice()); return; }
    for (let r = 0; r < rows; r++) if (!p.length || Math.abs(r - p[p.length - 1]) <= 1) { p.push(r); rec(p); p.pop(); }
  };
  rec([]);
  // Like real paytables: straight lines, then the symmetric shapes (V, U, zigzag), then the rest.
  // Symmetric lines come first because they cover every path across the first three reels.
  const order = rows === 3 ? [1, 0, 2] : rows === 4 ? [1, 2, 0, 3] : [...Array(rows).keys()];
  const score = (p) => {
    let ch = 0, tot = 0;
    for (let i = 1; i < p.length; i++) { const d = p[i] - p[i - 1]; if (d) ch++; tot += Math.abs(d); }
    if (!ch) return order.indexOf(p[0]) - 1000;
    const sym = p.every((v, i) => v === p[p.length - 1 - i]) ? 0 : 500;
    return sym + ch * 10 + tot + order.indexOf(p[0]) * 0.1;
  };
  all.sort((a, b) => score(a) - score(b) || a.join('').localeCompare(b.join('')));
  return all.slice(0, n);
}

// ───────── reel strips ─────────
function perReel(spec, reels) {
  return Array.from({ length: reels }, (_, r) =>
    Object.fromEntries(Object.entries(spec).map(([s, w]) => [s, Array.isArray(w) ? w[r] : w])));
}

function buildStrip(weights, stacks, seed, spread, rows) {
  const rng = seededRng(seed);
  const blocks = [];
  for (const [s, n] of Object.entries(weights)) {
    if (s === '_' || !n) continue;
    const size = stacks[s] || 1;
    for (let left = n; left > 0; left -= size) blocks.push(Array(Math.min(size, left)).fill(s));
  }
  shuffle(blocks, rng);
  let strip = blocks.flat();
  const blanks = weights._ || 0;
  if (blanks) { // classic reels: blanks sit between the symbols
    const S = strip.length, out = [];
    let given = 0;
    for (let i = 0; i < S; i++) {
      out.push(strip[i]);
      const want = Math.round(((i + 1) * blanks) / S) - given;
      for (let k = 0; k < want; k++) out.push('_');
      given += want;
    }
    strip = out;
  }
  // Scatters, collectors and gems show at most once per reel window.
  if (spread.size && rows > 1) {
    const L = strip.length;
    const near = (i) => {
      for (let d = 1; d < rows; d++) if (spread.has(strip[(i + d) % L]) || spread.has(strip[(i - d + L) % L])) return true;
      return false;
    };
    for (let pass = 0; pass < 50; pass++) {
      let moved = false;
      for (let i = 0; i < L; i++) {
        if (!spread.has(strip[i]) || !near(i)) continue;
        for (let tries = 0; tries < 300; tries++) {
          const j = rng.int(L);
          if (spread.has(strip[j]) || (blanks && strip[j] === '_')) continue;
          [strip[i], strip[j]] = [strip[j], strip[i]];
          if (!near(j)) { moved = true; break; }
          [strip[i], strip[j]] = [strip[j], strip[i]];
        }
      }
      if (!moved) break;
    }
  }
  return strip;
}

// ───────── compile ─────────
function parseVal(v, t) {
  if (typeof v === 'number') return { u: niceUnits(v * t.feat) };
  if (v === 'up') return { up: true };
  if (v.startsWith('fs')) return { fs: +v.slice(2) };
  if (/^x\d/.test(v)) return { x: +v.slice(1) };
  return { jp: v };
}
const valTab = (pairs, t) => wtab(pairs.map(([v, w]) => [parseVal(v, t), w]));

function compileFeature(f, t) {
  const c = { ...f };
  if (f.values) c.vals = valTab(f.values, t);
  if (f.type === 'holdspin') c.featVals = valTab([...f.values, ...(f.extra || [])], t);
  if (f.boosts) c.boostTab = valTab(f.boosts, t);
  if (f.wildMult) c.wildMultTab = wtab(f.wildMult);
  if (f.odds) { c.oddsTab = wtab(f.odds); c.levels = f.odds.map(([l]) => l); }
  if (f.segs) {
    c.segs = f.segs.map(([v]) => parseVal(v, t));
    c.segTab = wtab(f.segs.map(([, w], i) => [i, w]));
  }
  if (f.outer) {
    c.outerSegs = f.outer.map(([v]) => parseVal(v, t));
    c.outerTab = wtab(f.outer.map(([, w], i) => [i, w]));
  }
  if (f.fs) c.fsCfg = { type: 'freespins', ...f.fs };
  return c;
}

const cache = new Map();
export function getMachine(id, tune) {
  const t = tune || TUNING[id] || { pay: 1, feat: 1 };
  const key = `${id}|${t.pay}|${t.feat}`;
  if (!cache.has(key)) cache.set(key, compile(MACHINES.find((m) => m.id === id), t));
  return cache.get(key);
}

function compile(def, t) {
  const m = { ...def, def, tune: t, sym: def.symbols };
  m.ids = Object.keys(def.symbols);
  m.unit = t.pay / def.betCredits;
  m.lines = def.pay.lines ? makeLines(def.rows, def.reels, def.pay.lines) : null;
  m.paying = m.ids.filter((id) => def.symbols[id].pays && !def.symbols[id].kind);
  const spread = new Set(m.ids.filter((id) => ['scatter', 'collector', 'gem', 'trigger'].includes(def.symbols[id].kind)));
  m.strips = {};
  for (const [name, spec] of Object.entries(def.strips)) {
    if (name === 'stacks') continue;
    const per = Array.isArray(spec) ? spec : perReel(spec, def.reels);
    m.strips[name] = per.map((w, r) => buildStrip(w, def.strips.stacks || {}, hashSeed(`${def.id}:${name}:${r}`), spread, def.rows));
  }
  m.feats = def.features.map((f) => compileFeature(f, t));
  m.byType = Object.fromEntries(m.feats.map((f) => [f.type, f]));
  m.valTabs = {};
  for (const f of m.feats) if (f.vals) m.valTabs[f.type] = f.vals;
  m.scatterPays = def.scatter ? Object.fromEntries(Object.entries(def.scatter.pays).map(([k, v]) => [k, niceUnits(v * t.pay)])) : null;
  m.jpLevels = Object.keys(def.jackpots);
  return m;
}

export function seedJackpots(m) {
  return Object.fromEntries(Object.entries(m.def.jackpots).map(([k, j]) => [k, j.seed]));
}

// ───────── evaluation ─────────
function wildFactor(m, w) {
  if (!m.wildMult || !w) return 1;
  return m.wildMult.mode === 'each' ? m.wildMult.v ** w : m.wildMult.v;
}

// Playing fewer lines (as on real machines): only the first L lines pay, and each line is worth 1/L of the bet,
// so every line keeps the same value per credit and the return per line doesn't change.
const activeLines = (m, ctx) => Math.min(m.lines.length, Math.max(1, ctx?.lines || m.lines.length));

function evalLines(m, grid, res, mult, L) {
  const W = m.wild, S = m.sym, unit = m.tune.pay / L;
  for (let li = 0; li < L; li++) {
    const line = m.lines[li];
    const syms = line.map((row, r) => grid[r][row]);
    let best = null;
    let wc = 0;
    while (W && wc < syms.length && syms[wc] === W) wc++;
    if (wc && S[W].pays?.[wc]) best = { sym: W, count: wc, credits: S[W].pays[wc], wm: 1 };
    const base = syms.find((s) => s !== W);
    if (base && S[base].pays && !S[base].kind) {
      let c = 0, w = 0;
      while (c < syms.length && (syms[c] === base || syms[c] === W)) { if (syms[c] === W) w++; c++; }
      const p = S[base].pays[c];
      if (p) {
        const wm = wildFactor(m, w);
        if (!best || p * wm > best.credits * best.wm) best = { sym: base, count: c, credits: p, wm };
      }
    }
    if (best) {
      const amt = best.credits * best.wm * unit * mult;
      res.wins.push({ kind: 'line', line: li, sym: best.sym, count: best.count, wm: best.wm, cells: line.slice(0, best.count).map((row, r) => [r, row]), amt });
      res.win += amt;
    }
  }
}

function evalWays(m, grid, res, mult, wm, spinM) {
  const W = m.wild;
  for (const s of m.paying) {
    let all = 1, plain = 1, allCount = 1, k = 0;
    for (let r = 0; r < m.reels; r++) {
      let n = 0, w = 0, wc = 0;
      for (let c = 0; c < m.rows; c++) {
        const x = grid[r][c];
        if (x === s) n++;
        else if (x === W) { wc++; w += wm ? wm[r][c] : 1; }
      }
      if (n + wc === 0) break;
      all *= n + w; plain *= n; allCount *= n + wc; k++;
    }
    const p = m.sym[s].pays[k];
    if (!p) continue;
    const factor = spinM ? plain + spinM * (allCount - plain) : all;
    const amt = p * factor * m.unit * mult;
    const cells = [];
    for (let r = 0; r < k; r++) for (let c = 0; c < m.rows; c++) if (grid[r][c] === s || grid[r][c] === W) cells.push([r, c]);
    res.wins.push({ kind: 'ways', sym: s, count: k, ways: allCount, cells, amt, wildMult: allCount > plain && (spinM || wm) ? true : false });
    res.win += amt;
  }
}

function evalClassic(m, grid, res, L) {
  const W = m.wild, unit = m.tune.pay / L;
  for (let li = 0; li < L; li++) {
    const line = m.lines[li];
    const syms = line.map((row, r) => grid[r][row]);
    let best = null;
    for (const rule of m.def.rules) {
      let pay = 0, idx = [];
      if (rule.all) {
        const allW = W && syms.every((s) => s === W);
        if (rule.all.includes(W) ? allW : (!allW && syms.every((s) => rule.all.includes(s) || s === W))) {
          const w = rule.all.includes(W) ? 0 : syms.filter((s) => s === W).length;
          pay = rule.pay * wildFactor(m, w);
          idx = [0, 1, 2];
        }
      } else if (rule.count) {
        let n = 0, w = 0;
        for (let i = 0; i < syms.length; i++) {
          const s = syms[i];
          if (rule.of.includes(s)) { n++; idx.push(i); }
          else if (s === W && !rule.of.includes(W)) { n++; w++; idx.push(i); }
          else if (rule.left) break;
        }
        if (n >= rule.count) pay = rule.pay * (rule.mult === false ? 1 : wildFactor(m, w));
      }
      if (pay > (best?.pay || 0)) best = { rule, pay, idx };
    }
    if (best) {
      const amt = best.pay * unit;
      const r = best.rule;
      res.wins.push({ kind: 'line', line: li, rule: r, cells: best.idx.map((i) => [i, line[i]]), amt, sym: r.all ? r.all[0] : r.of[0], count: r.all ? 3 : r.count });
      res.win += amt;
    }
  }
}

function cellsOf(m, grid, sym) {
  const out = [];
  for (let r = 0; r < m.reels; r++) for (let c = 0; c < m.rows; c++) if (grid[r][c] === sym) out.push([r, c]);
  return out;
}

// ───────── spins ─────────
function spinOnce(m, ctx, st) {
  const rng = ctx.rng;
  const free = st.mode === 'free';
  const fsCfg = st.fs;
  const strips = (free && fsCfg?.strips && m.strips[fsCfg.strips]) || m.strips.base;
  const grid = [];
  for (let r = 0; r < m.reels; r++) {
    const s = strips[r], stop = rng.int(s.length), col = [];
    for (let c = 0; c < m.rows; c++) col.push(s[(stop + c) % s.length]);
    grid.push(col);
  }
  const res = { mode: st.mode, grid, vals: null, wm: null, wins: [], win: 0, feats: [], comp: zeroComp(), jps: [], total: 0 };

  // cash values on value-bearing symbols
  for (let r = 0; r < m.reels; r++) for (let c = 0; c < m.rows; c++) {
    const v = m.sym[grid[r][c]].valued;
    if (v) {
      res.vals ??= grid.map((col) => col.map(() => null));
      res.vals[r][c] = wpick(rng, jtab(ctx, m.valTabs[v]));
    }
  }
  const mult = free ? fsCfg.mult || 1 : 1;
  if (free && fsCfg.wildMultTab) res.wm = grid.map((col) => col.map((s) => (s === m.wild ? wpick(rng, fsCfg.wildMultTab) : 1)));
  let spinM = null;
  if (free && st.opt) { spinM = st.opt.mults[rng.int(st.opt.mults.length)]; res.spinMult = spinM; }

  if (m.def.pay.type === 'lines') evalLines(m, grid, res, mult, activeLines(m, ctx));
  else if (m.def.pay.type === 'ways') evalWays(m, grid, res, mult, res.wm, spinM);
  else evalClassic(m, grid, res, activeLines(m, ctx));

  if (m.scatterPays) {
    const cells = cellsOf(m, grid, m.def.scatter.sym);
    const keys = Object.keys(m.scatterPays).map(Number);
    const p = m.scatterPays[Math.min(cells.length, Math.max(...keys))];
    if (cells.length >= Math.min(...keys) && p) {
      const amt = p * mult;
      res.wins.push({ kind: 'scatter', sym: m.def.scatter.sym, count: cells.length, cells, amt });
      res.win += amt;
    }
  }
  res.comp.pay = res.win;

  // features
  for (const f of m.feats) {
    switch (f.type) {
      case 'holdspin': {
        const cells = cellsOf(m, grid, f.sym);
        if (cells.length >= (free ? f.fsTrigger || f.trigger : f.trigger))
          res.feats.push(runHoldSpin(m, f, ctx, cells.map(([r, c]) => ({ r, c, v: res.vals[r][c] }))));
        break;
      }
      case 'rush': {
        const cells = cellsOf(m, grid, f.sym);
        if (cells.length >= (free ? f.fsTrigger || f.trigger : f.trigger)) res.feats.push(runRush(m, f, ctx, cells));
        break;
      }
      case 'board': {
        const cells = cellsOf(m, grid, f.sym);
        if (cells.length >= (free ? f.fsTrigger || f.trigger : f.trigger)) res.feats.push(runBoard(m, f, ctx, cells, false));
        else if (f.mystery && cells.length >= f.mystery.min && rng.chance(f.mystery.p)) res.feats.push(runBoard(m, f, ctx, cells, true));
        break;
      }
      case 'collect': {
        const col = cellsOf(m, grid, f.collector);
        const coins = cellsOf(m, grid, f.coin);
        if (!col.length || !coins.length) break;
        let u = 0, j = 0;
        const jps = [];
        const list = coins.map(([r, c]) => {
          const v = res.vals[r][c];
          if (v.u) u += v.u; else { j += ctx.jp[v.jp]; jps.push(v.jp); }
          return { r, c, v };
        });
        res.feats.push({ type: 'collect', collector: col, coins: list, win: u + j, jps, comp: { pay: 0, feat: u, jp: j } });
        break;
      }
      case 'zone': {
        const col = cellsOf(m, grid, f.collector);
        const gems = cellsOf(m, grid, f.gem);
        if (col.length && gems.length) res.feats.push(runZone(m, f, ctx, gems.length, [...col, ...gems]));
        break;
      }
      case 'match3': {
        const p = f.p * (jtab(ctx, f.oddsTab, (l) => l, () => null, true).scale || 1);
        if (m.wild && cellsOf(m, grid, m.wild).length && rng.chance(Math.min(1, p))) res.feats.push(runMatch3(m, f, ctx));
        break;
      }
      case 'wheel': {
        if (free) break;
        const t = f.trigger;
        let cells = null;
        if (t.count) { const c = cellsOf(m, grid, t.sym); if (c.length >= t.count) cells = c; }
        else if (grid[t.reel][t.row] === t.sym) cells = [[t.reel, t.row]];
        if (cells) res.feats.push(runWheel(m, f, ctx, cells));
        break;
      }
      case 'freespins': {
        const cells = cellsOf(m, grid, f.sym);
        if (cells.length < 3) break;
        const keys = Object.keys(f.awards).map(Number);
        const award = f.awards[Math.min(cells.length, Math.max(...keys))];
        if (free) {
          if (f.retrig && fsCfg === f) { res.retrigger = st.opt ? st.opt.spins : award; res.retrigCells = cells; }
        } else if (f.choice) res.pending = { type: 'fschoice', cells };
        else res.feats.push(runFreeSpins(m, f, ctx, award, null, cells));
        break;
      }
    }
  }
  res.total = res.win;
  for (const f of res.feats) { res.total += f.win; addComp(res.comp, f.comp); res.jps.push(...f.jps); }
  return res;
}

export function playSpin(m, ctx) {
  return spinOnce(m, ctx, { mode: 'base' });
}

// ───────── bought features ─────────
// Features a player can buy straight away, and their names on the buy screen.
export const BUY_NAMES = { holdspin: 'Hold & Spin', rush: 'Rhino Rampage', board: 'Star Board', zone: 'Cash Zone', freespins: 'Free Games', wheel: 'Wheel Bonus' };
export const buyable = (m) => m.feats.filter((f) => BUY_NAMES[f.type]).map((f) => f.type);
// Did this spin start that feature itself (not one nested inside another)? A free-games choice counts as free games.
export const startsFeature = (res, type) => res.feats.some((f) => f.type === type) || (type === 'freespins' && !!res.pending);
// A bought spin is an ordinary spin that starts the feature: spins are played until one does, so everything that
// follows (the feature, its prizes, any line wins on that spin) is exactly what that trigger would give anyway.
export function buySpin(m, ctx, type, tries = 5_000_000) {
  for (let i = 0; i < tries; i++) {
    const res = playSpin(m, ctx);
    if (startsFeature(res, type)) return res;
  }
  return null;
}

// Feature mode: each spin has a 1 in n chance of starting one of the machine's features (picked evenly), and the other
// spins start none, so the chance is exactly what was asked for. Machines without features play as normal.
export function featureSpin(m, ctx, n) {
  const types = buyable(m);
  if (types.length && ctx.rng.int(n) === 0) return buySpin(m, ctx, types[ctx.rng.int(types.length)]);
  let res;
  do res = playSpin(m, ctx); while (types.some((t) => startsFeature(res, t)));
  return res;
}

// Free games where the player picks an option (Lucky Panda)
export function resolveChoice(m, ctx, pending, optIdx) {
  const f = m.byType.freespins;
  const opt = f.choice[optIdx];
  return runFreeSpins(m, f, ctx, opt.spins, opt, pending.cells);
}

function runFreeSpins(m, f, ctx, count, opt, cells) {
  const out = { type: 'freespins', count, opt, mult: f.mult || 1, spins: [], win: 0, comp: zeroComp(), jps: [], cells, retriggers: 0 };
  let left = count, guard = 0;
  while (left > 0 && guard++ < 300) {
    left--;
    const s = spinOnce(m, ctx, { mode: 'free', fs: f, opt });
    if (s.retrigger) { left += s.retrigger; out.retriggers++; }
    s.left = left;
    out.spins.push(s);
    out.win += s.total; addComp(out.comp, s.comp); out.jps.push(...s.jps);
  }
  return out;
}

// Link-style Hold & Spin: values lock, 3 respins that reset whenever something new lands.
function runHoldSpin(m, f, ctx, start) {
  const C = m.rows, N = m.reels * C, rng = ctx.rng;
  const lock = new Array(N).fill(null);
  for (const s of start) lock[s.r * C + s.c] = s.v;
  let filled = start.length, left = f.spins;
  const steps = [];
  while (left > 0 && filled < N) {
    const add = [];
    let p = f.pLand * (f.decay ?? 1) ** Math.max(0, filled - f.trigger);
    if (filled === N - 1) p = Math.min(1, p * grandGate(ctx));
    const tab = jtab(ctx, f.featVals);
    for (let i = 0; i < N; i++) {
      if (!lock[i] && rng.r() < p) { const v = wpick(rng, tab); lock[i] = v; add.push({ r: (i / C) | 0, c: i % C, v }); }
    }
    filled += add.length;
    left = add.length ? f.spins : left - 1;
    steps.push({ add, left });
  }
  let credits = 0, jpw = 0, dbl = 0;
  const jps = [];
  for (const v of lock) {
    if (!v) continue;
    if (v.u) credits += v.u;
    else if (v.jp) { jpw += ctx.jp[v.jp]; jps.push(v.jp); }
    else if (v.x) dbl++;
  }
  const mult = 2 ** dbl;
  credits *= mult;
  const grand = filled === N;
  if (grand) { jpw += ctx.jp.grand; jps.push('grand'); }
  return { type: 'holdspin', start, steps, mult, grand, win: credits + jpw, jps, comp: { pay: 0, feat: credits, jp: jpw } };
}

// Rhino Rampage: every new rhino collects all prizes on screen, then becomes a prize itself.
function runRush(m, f, ctx, cells) {
  const C = m.rows, N = m.reels * C, rng = ctx.rng;
  const prize = new Array(N).fill(null);
  const vals = jtab(ctx, f.vals);
  const start = cells.map(([r, c]) => { const v = wpick(rng, vals); prize[r * C + c] = v; return { r, c, v }; });
  let filled = start.length, left = f.spins, credits = 0, jpw = 0;
  const steps = [], jps = [];
  const sum = () => {
    let u = 0, j = 0;
    const l = [];
    for (const v of prize) if (v) { if (v.u) u += v.u; else { j += ctx.jp[v.jp]; l.push(v.jp); } }
    return { u, j, l };
  };
  while (left > 0 && filled < N) {
    const add = [];
    let p = f.pLand * (f.decay ?? 1) ** Math.max(0, filled - f.trigger);
    if (filled === N - 1) p = Math.min(1, p * grandGate(ctx));
    for (let i = 0; i < N; i++) if (!prize[i] && rng.r() < p) add.push(i);
    if (add.length) {
      const s = sum();
      credits += s.u; jpw += s.j; jps.push(...s.l);
      const reveal = add.map((i) => { const v = wpick(rng, vals); prize[i] = v; return { r: (i / C) | 0, c: i % C, v }; });
      filled += add.length; left = f.spins;
      steps.push({ reveal, collect: s.u + s.j, left });
    } else { left--; steps.push({ reveal: [], collect: 0, left }); }
  }
  const fin = sum();
  credits += fin.u; jpw += fin.j; jps.push(...fin.l);
  const grand = filled === N;
  if (grand) { jpw += ctx.jp.grand; jps.push('grand'); }
  return { type: 'rush', start, steps, final: fin.u + fin.j, grand, win: credits + jpw, jps, comp: { pay: 0, feat: credits, jp: jpw } };
}

// Cosmic Collector: stars on reels 2–4 fill a 3×4 board; boosters on reel 1 stick to their row.
function runBoard(m, f, ctx, cells, mystery) {
  const rng = ctx.rng, SL = 4;
  const board = [[], [], []], extra = [0, 0, 0], jstars = [];
  const boost = [0, 1, 2].map(() => ({ m: 1, jps: [] }));
  const place = (r, v) => {
    if (v.jp) jstars.push(v.jp);
    if (board[r].length < SL) { board[r].push(v); return true; }
    if (v.u) extra[r] += v.u;
    return false;
  };
  const vals = jtab(ctx, f.vals), boostT = jtab(ctx, f.boostTab, undefined, () => null, true);
  const pBoost = Math.min(1, f.pBoost * (boostT.scale || 1));
  const start = cells.map(([, c]) => { const v = wpick(rng, vals); place(c, v); return { row: c, v }; });
  const filledCount = () => board[0].length + board[1].length + board[2].length;
  let left = f.spins;
  const steps = [];
  while (left > 0 && filledCount() < 12) {
    const boosts = [], stars = [];
    for (let r = 0; r < 3; r++) {
      if (rng.r() < pBoost) {
        const b = wpick(rng, boostT);
        if (b.x) boost[r].m = boost[r].m === 1 ? b.x : Math.min(10, boost[r].m + b.x);
        else boost[r].jps.push(b.jp);
        boosts.push({ r, b, m: boost[r].m });
      }
    }
    let fresh = false;
    let p = f.pStar * (f.decay ?? 1) ** Math.max(0, filledCount() - f.trigger);
    if (filledCount() === 11) p = Math.min(1, p * grandGate(ctx));
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) {
      if (rng.r() < p) {
        const v = wpick(rng, vals);
        const slot = board[r].length;
        const filled = place(r, v);
        fresh ||= filled;
        stars.push({ r, c, v, filled, slot });
      }
    }
    left = fresh ? f.spins : left - 1;
    steps.push({ boosts, stars, left });
  }
  let credits = 0, jpw = 0;
  const jps = [], rowWins = [];
  for (let r = 0; r < 3; r++) {
    if (!board[r].length) { rowWins.push({ base: 0, u: 0, jp: 0, m: boost[r].m, jps: [] }); continue; }
    let base = extra[r];
    for (const v of board[r]) if (v.u) base += v.u;
    const u = base * boost[r].m;
    let rj = 0;
    for (const j of boost[r].jps) { rj += ctx.jp[j]; jps.push(j); }
    credits += u; jpw += rj;
    rowWins.push({ base, u, jp: rj, m: boost[r].m, jps: boost[r].jps.slice() });
  }
  for (const j of jstars) { jpw += ctx.jp[j]; jps.push(j); }
  const grand = filledCount() === 12;
  if (grand) { jpw += ctx.jp.grand; jps.push('grand'); }
  return { type: 'board', mystery, cells, start, steps, rowWins, grand, win: credits + jpw, jps, comp: { pay: 0, feat: credits, jp: jpw } };
}

// Kraken Cash Zone: 5×5 grid, coins inside the zone are paid; each emerald grows the zone and adds a spin.
function runZone(m, f, ctx, gemCount, cells) {
  const rng = ctx.rng, Z = f.size;
  let z = Math.min(Z, f.start + Math.max(0, gemCount - 1));
  const startZ = z;
  let left = f.spins, credits = 0, jpw = 0, guard = 0;
  const steps = [], jps = [], vals = jtab(ctx, f.vals);
  while (left > 0 && guard++ < 80) {
    left--;
    const coins = [], gems = [];
    for (let r = 0; r < Z; r++) for (let c = 0; c < Z; c++) {
      const x = rng.r();
      if (x < f.pGem) gems.push({ r, c });
      else if (x < f.pGem + f.pCoin) coins.push({ r, c, v: wpick(rng, vals) });
    }
    const zBefore = z;
    for (let g = 0; g < gems.length; g++) { left++; if (z < Z) z++; }
    let paid = 0;
    for (const co of coins) {
      co.in = co.r < z && co.c >= Z - z;
      if (!co.in) continue;
      if (co.v.u) { credits += co.v.u; paid += co.v.u; }
      else { const a = ctx.jp[co.v.jp]; jpw += a; paid += a; jps.push(co.v.jp); }
    }
    steps.push({ coins, gems, z, zBefore, paid, left });
  }
  return { type: 'zone', cells, startZ, steps, win: credits + jpw, jps, comp: { pay: 0, feat: credits, jp: jpw } };
}

// Pick bubbles until three jackpots match. The prize is decided first; picks only reveal it.
function runMatch3(m, f, ctx) {
  const rng = ctx.rng;
  const prize = wpick(rng, jtab(ctx, f.oddsTab, (l) => l, () => null, true));
  const others = f.levels.filter((l) => l !== prize);
  const pool = [prize, prize];
  for (const o of others) { const n = rng.int(3); for (let i = 0; i < n; i++) pool.push(o); }
  shuffle(pool, rng);
  const seq = [...pool, prize];
  const counts = {};
  for (const s of seq) counts[s] = (counts[s] || 0) + 1;
  const rest = [];
  while (seq.length + rest.length < 12) {
    const cands = others.filter((o) => (counts[o] || 0) < 2);
    const o = cands.length ? cands[rng.int(cands.length)] : prize;
    counts[o] = (counts[o] || 0) + 1;
    rest.push(o);
  }
  shuffle(rest, rng);
  const amt = ctx.jp[prize];
  return { type: 'match3', prize, seq, rest, win: amt, jps: [prize], comp: { pay: 0, feat: 0, jp: amt } };
}

function runWheel(m, f, ctx, cells) {
  const rng = ctx.rng;
  const idx = wpick(rng, jtab(ctx, f.segTab, (i) => f.segs[i].jp, (i) => f.segs[i].u)), seg = f.segs[idx];
  const out = { type: 'wheel', cells, idx, seg, outer: null, fs: null, win: 0, jps: [], comp: zeroComp() };
  const award = (s) => {
    if (s.u) { out.win += s.u; out.comp.feat += s.u; }
    else if (s.jp) { const a = ctx.jp[s.jp]; out.win += a; out.comp.jp += a; out.jps.push(s.jp); }
  };
  if (seg.up) { const j = wpick(rng, jtab(ctx, f.outerTab, (i) => f.outerSegs[i].jp, (i) => f.outerSegs[i].u)); out.outer = { idx: j, seg: f.outerSegs[j] }; award(f.outerSegs[j]); }
  else if (seg.fs) {
    const fs = runFreeSpins(m, f.fsCfg, ctx, seg.fs, null, null);
    out.fs = fs; out.win += fs.win; addComp(out.comp, fs.comp); out.jps.push(...fs.jps);
  } else award(seg);
  return out;
}

// Walks a result and returns every feature in it, nested ones included (used for stats).
export function allFeatures(res) {
  const out = [];
  const walk = (r) => {
    for (const f of r.feats || []) {
      out.push(f);
      if (f.type === 'freespins') f.spins.forEach(walk);
      if (f.type === 'wheel' && f.fs) { out.push(f.fs); f.fs.spins.forEach(walk); }
    }
  };
  walk(res);
  return out;
}
