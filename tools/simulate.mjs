// Plays millions of spins per machine to measure (and with --tune, set) each machine's return to player.
//   node tools/simulate.mjs                 check every machine with the current tuning
//   node tools/simulate.mjs --tune          re-tune every machine and rewrite app/js/engine/tuning.js
//   options: --spins=2000000  --only=opal,koi
//            --bet=1:10   play at a real bet (denomination in cents : credits per line [: lines played]), with the jackpots at their
//                         real amounts for that bet, to check the return holds at any bet
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';

const ENGINE = new URL('../app/js/engine/engine.js', import.meta.url);
const RNG = new URL('../app/js/engine/rng.js', import.meta.url);
const TUNING_FILE = new URL('../app/js/engine/tuning.js', import.meta.url);

if (isMainThread) {
  const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
  const N = Number(arg('spins', 2_000_000));
  const only = arg('only', null)?.split(',');
  const mode = process.argv.includes('--tune') ? 'tune' : 'check';
  const bet = arg('bet', null)?.split(':').map(Number) || null;
  const { MACHINES, TUNING } = await import(ENGINE);
  const ids = MACHINES.map((m) => m.id).filter((id) => !only || only.includes(id));
  const results = {};
  const poolSize = Math.max(1, Math.min(ids.length, os.cpus().length - 1));
  const t0 = Date.now();
  await new Promise((done) => {
    let i = 0, active = 0;
    const next = () => {
      if (i >= ids.length && active === 0) return done();
      while (active < poolSize && i < ids.length) {
        const id = ids[i++];
        active++;
        const w = new Worker(new URL(import.meta.url), { workerData: { id, N, mode, bet } });
        w.on('message', (r) => { results[id] = r; });
        w.on('error', (e) => console.error(id, e));
        w.on('exit', () => { active--; next(); });
      }
    };
    next();
  });
  const pct = (x) => (x * 100).toFixed(2).padStart(6) + '%';
  console.log(`\n${mode === 'tune' ? 'Tuned' : 'Checked'} ${ids.length} machines, ${N.toLocaleString()} spins each, in ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
  console.log('machine    target   measured  lines   feat    jp      hit    sd     max      features (1 in N spins)');
  for (const id of ids) {
    const r = results[id];
    if (!r) { console.log(id, 'FAILED'); continue; }
    const feats = Object.entries(r.feats).map(([k, v]) => `${k} ${v}`).join(', ');
    console.log(`${id.padEnd(9)} ${pct(r.target)} ${pct(r.rtp)} ${r.exGrand != null ? "ex-grand " + pct(r.exGrand) : ""} ${pct(r.P)} ${pct(r.F)} ${pct(r.J)} ${pct(r.hit)} ${r.sd.toFixed(1).padStart(5)} ${r.max.toFixed(0).padStart(6)}x  ${feats}${r.note ? '  ' + r.note : ''}`);
  }
  if (mode === 'tune') {
    const out = { ...TUNING };
    for (const id of ids) {
      const r = results[id];
      if (r) out[id] = { pay: +r.pay.toFixed(5), feat: +r.feat.toFixed(5), hit: +r.hit.toFixed(4), freq: r.feats };
    }
    const body = Object.entries(out).map(([id, t]) => `  ${id}: ${JSON.stringify(t)},`).join('\n');
    fs.writeFileSync(TUNING_FILE, `// Written by tools/simulate.mjs --tune. Scales each machine's pays (pay) and feature prizes (feat) to its target RTP.\n// hit = share of spins that win something; freq = a feature starts about once every N spins.\nexport default {\n${body}\n};\n`);
    console.log('\nWrote app/js/engine/tuning.js');
  }
} else {
  const { id, N, mode, bet } = workerData;
  const E = await import(ENGINE);
  const { seededRng, hashSeed } = await import(RNG);
  const def = E.MACHINES.find((m) => m.id === id);
  const progRate = Object.values(def.jackpots).reduce((s, j) => s + (j.rate || 0), 0);

  const run = (tune, seed, n) => {
    const m = E.getMachine(id, tune);
    const rng = seededRng(seed);
    const ctx = bet && Object.keys(def.jackpots).length
      ? { rng, lines: bet[2], ...E.jackpotCtx(m, bet[0], (bet[2] && def.pay.lines > 1 ? bet[2] : def.betCredits) * bet[1] * bet[0]) }
      : { rng, jp: E.seedJackpots(m) };
    let P = 0, F = 0, J = 0, T = 0, hits = 0, sq = 0, max = 0;
    const counts = {}, opt = {}, fw = {}, jc = {};
    const nOpts = m.byType.freespins?.choice?.length || 0;
    for (let i = 0; i < n; i++) {
      const res = E.playSpin(m, ctx);
      let tot = res.total;
      P += res.comp.pay; F += res.comp.feat; J += res.comp.jp;
      for (const f of E.allFeatures(res)) { counts[f.type] = (counts[f.type] || 0) + 1; (fw[f.type] ??= [0, 0]); fw[f.type][0] += f.win; fw[f.type][1]++; for (const j of f.jps || []) jc[j] = (jc[j] || 0) + 1; }
      if (res.pending) {
        const k = rng.int(nOpts);
        const fs = E.resolveChoice(m, ctx, res.pending, k);
        tot += fs.win; P += fs.comp.pay; F += fs.comp.feat; J += fs.comp.jp;
        counts.freespins = (counts.freespins || 0) + 1;
        (opt[k] ??= [0, 0])[0] += fs.win; opt[k][1]++;
      }
      T += tot;
      if (tot > 0) hits++;
      sq += tot * tot;
      if (tot > max) max = tot;
    }
    const mean = T / n;
    const feats = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Math.round(n / v)]));
    const avg = Object.entries(fw).map(([k, [s, c]]) => `${k} avg ${(s / c).toFixed(1)}x`).join(', ');
    const jps = Object.entries(jc).map(([k, c]) => `${k} 1/${Math.round(n / c)} (${(c * ctx.jp[k] / n * 100).toFixed(2)}%)`).join(' ');
    const exGrand = mean - (jc.grand || 0) * (ctx.jp.grand || 0) / n;
    let note = (avg ? ' | ' + avg : '') + (jps ? ' | jp ' + jps : '');
    note += Object.keys(opt).length ? ' | options avg: ' + Object.entries(opt).map(([k, [s, c]]) => `${k}:${(s / c).toFixed(1)}x`).join(' ') : '';
    return { exGrand, P: P / n, F: F / n, J: J / n, rtp: mean, hit: hits / n, sd: Math.sqrt(sq / n - mean * mean), max, feats, note };
  };

  // Classic reels with no features: every reel-stop combination can be counted exactly, so no sampling noise.
  const exact = (tune) => {
    const m = E.getMachine(id, tune);
    const lens = m.strips.base.map((st) => st.length);
    let queue = [], total = 0, hits = 0, sq = 0, max = 0, n = 0;
    const rng = { r: () => 0.5, int: () => queue.shift(), chance: () => false };
    const ctx = { rng, jp: E.seedJackpots(m) };
    const rec = (r, stops) => {
      if (r === lens.length) {
        queue = stops.slice();
        const t = E.playSpin(m, ctx).total;
        total += t; sq += t * t; n++; if (t > 0) hits++; if (t > max) max = t;
        return;
      }
      for (let i = 0; i < lens[r]; i++) { stops.push(i); rec(r + 1, stops); stops.pop(); }
    };
    rec(0, []);
    const mean = total / n;
    return { P: mean, F: 0, J: 0, rtp: mean, hit: hits / n, sd: Math.sqrt(sq / n - mean * mean), max, feats: {}, note: ` | exact over ${n.toLocaleString()} combinations` };
  };
  const T = def.rtp;
  if (def.pay.type === 'classic' && !def.features.length) {
    let tune = { pay: 1, feat: 1 };
    if (mode === 'tune') tune.pay = T / exact(tune).P;
    else if (E.TUNING[id]) tune = { pay: E.TUNING[id].pay, feat: 1 };
    const r = exact(tune);
    parentPort.postMessage({ ...r, target: T, pay: tune.pay, feat: 1 });
  } else {
  let tune = { pay: 1, feat: 1 };
  if (mode === 'tune') {
    const p1 = run({ pay: 1, feat: 1 }, hashSeed(id + 'p1'), N);
    const feat = p1.F > 0 ? (def.featShare * T) / p1.F : 1;
    const p2 = run({ pay: 1, feat }, hashSeed(id + 'p2'), N);
    const pay = (T - progRate - p2.J - p2.F) / p2.P;
    tune = { pay, feat };
  } else {
    tune = E.TUNING[id] ? { pay: E.TUNING[id].pay, feat: E.TUNING[id].feat } : tune;
  }
  const r = run(tune, hashSeed(id + 'check' + Date.now()), N);
  parentPort.postMessage({ ...r, rtp: r.rtp + progRate, target: T, pay: tune.pay, feat: tune.feat });
  }
}
