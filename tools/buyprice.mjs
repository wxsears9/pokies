// Works out the price of every bought feature and writes app/js/engine/buyprices.js.
// A price is what a spin that starts the feature pays back on average, divided by the machine's return to player,
// so buying a feature returns the same share as playing for it.
//   node tools/buyprice.mjs                     every machine, 40,000 bought features each
//   options: --buys=40000  --only=rhino,koi
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';

const ENGINE = new URL('../app/js/engine/engine.js', import.meta.url);
const RNG = new URL('../app/js/engine/rng.js', import.meta.url);
const OUT = new URL('../app/js/engine/buyprices.js', import.meta.url);

if (isMainThread) {
  const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
  const N = Number(arg('buys', 40_000));
  const only = arg('only', null)?.split(',');
  const E = await import(ENGINE);
  const jobs = [];
  for (const def of E.MACHINES) {
    if (only && !only.includes(def.id)) continue;
    for (const type of E.buyable(E.getMachine(def.id))) jobs.push({ id: def.id, type, N });
  }
  let prev = {};
  try { prev = (await import(OUT)).default; } catch { /* first run */ }
  const out = only ? structuredClone(prev) : {};
  const pool = Math.max(1, os.cpus().length - 1);
  const t0 = Date.now();
  await new Promise((done) => {
    let i = 0, active = 0;
    const next = () => {
      if (i >= jobs.length && !active) return done();
      while (active < pool && i < jobs.length) {
        const job = jobs[i++];
        active++;
        const w = new Worker(new URL(import.meta.url), { workerData: job });
        w.on('message', (r) => {
          (out[job.id] ??= {})[job.type] = r.price;
          console.log(`${job.id.padEnd(9)} ${job.type.padEnd(10)} ${String(r.price).padStart(4)}× bet   (pays back ${r.ev.toFixed(1)}× ±${r.se.toFixed(1)}, starts 1 in ${r.every} spins)`);
        });
        w.on('error', (e) => console.error(job.id, job.type, e));
        w.on('exit', () => { active--; next(); });
      }
    };
    next();
  });
  const body = Object.entries(out).map(([id, p]) => `  ${id}: ${JSON.stringify(p)},`).join('\n');
  fs.writeFileSync(OUT, `// Written by tools/buyprice.mjs. Price of each bought feature, in multiples of the total bet.\nexport default {\n${body}\n};\n`);
  console.log(`\nWrote app/js/engine/buyprices.js in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} else {
  const { id, type, N } = workerData;
  const E = await import(ENGINE);
  const { seededRng, hashSeed } = await import(RNG);
  const m = E.getMachine(id);
  const rng = seededRng(hashSeed(`${id}:${type}:buy`));
  const ctx = { rng, jp: E.seedJackpots(m) };
  const nOpts = m.byType.freespins?.choice?.length || 0;
  let sum = 0, sq = 0, spins = 0;
  for (let i = 0; i < N; i++) {
    let res;
    do { res = E.playSpin(m, ctx); spins++; } while (!E.startsFeature(res, type));
    let tot = res.total;
    if (res.pending) tot += E.resolveChoice(m, ctx, res.pending, rng.int(nOpts)).win;
    sum += tot; sq += tot * tot;
  }
  const ev = sum / N, sd = Math.sqrt(sq / N - ev * ev);
  // Progressive meters grow by a share of every bet, and that share counts towards the return (as in simulate.mjs).
  const prog = Object.values(m.def.jackpots).reduce((s, j) => s + (j.rate || 0), 0);
  parentPort.postMessage({ ev, se: sd / Math.sqrt(N), every: Math.round(spins / N), price: Math.max(2, Math.round(ev / (m.def.rtp - prog))) });
}
