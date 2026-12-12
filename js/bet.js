// The bet panel, the way Australian pokies do it: pick a denomination, how many lines to play, and how many
// credits to bet on each line. Ways games bet a multiple of their base credits instead of choosing lines.
// Jackpot games play every line and bet ×1 to ×10, like Lightning Link and Dragon Link (you can't pick lines).
// Total bet = lines × credits per line × denomination, up to $10 a spin.
export const MAX_BET = 1000; // cents
export const DENOMS = [1, 2, 5, 10, 20, 50, 100, 200];
export const CPL = [1, 2, 3, 5, 10];
const LINE_STEPS = { 5: [1, 3, 5], 20: [1, 5, 10, 15, 20], 25: [1, 5, 10, 15, 20, 25], 40: [1, 10, 20, 30, 40], 50: [1, 10, 20, 30, 40, 50] };

export const denomLabel = (c) => (c >= 100 ? `$${c / 100}` : `${c}c`);

export const hasJackpots = (d) => Object.keys(d.jackpots).length > 0;

// Denominations a machine offers: the smallest bet must fit under $10, and on jackpot games the MINOR (which
// follows the denomination) must stay below the MAJOR, as on the real link games (1c, 2c, 5c).
export function denomsFor(d) {
  const j = d.jackpots;
  const minCredits = d.pay.lines > 1 && !hasJackpots(d) ? 1 : d.betCredits; // line games can play 1 line
  return DENOMS.filter((den) => minCredits * den <= MAX_BET && !(j.minor?.cr && j.major?.usd && j.minor.cr * den >= j.major.usd * 100));
}

// What this machine lets you choose
export function betOptions(d) {
  const maxLines = d.pay.lines || 0;
  const fixed = hasJackpots(d) && maxLines > 1;
  return {
    lines: maxLines > 1 && !fixed ? LINE_STEPS[maxLines] || [maxLines] : null,
    ways: d.pay.type === 'ways',
    mult: fixed, // jackpot game: every line, bet ×1–×10
    base: d.betCredits, // credits in one bet at 1 credit per line (or ×1 for ways)
    cpl: CPL,
    denoms: denomsFor(d),
  };
}

// credits per spin
export function credits(d, ms) {
  const o = betOptions(d);
  return (o.lines ? ms.lines : o.ways ? o.base : d.pay.lines || 1) * ms.cpl;
}
export const totalCents = (d, ms) => credits(d, ms) * ms.denom;

// Fill in missing choices, carry over an old saved bet, and keep the total within the limit.
export function normalise(d, ms) {
  const o = betOptions(d);
  const full = o.lines ? o.lines[o.lines.length - 1] : null;
  if (ms.denom == null || ms.cpl == null) {
    const target = ms.oldTotal || 100;
    let best = null;
    for (const den of o.denoms) for (const c of CPL) {
      const t = (full || (o.ways ? o.base : d.pay.lines || 1)) * c * den;
      if (t > target || t > MAX_BET) continue;
      const score = target - t + den / 1000; // closest to the old bet, then the smaller coin
      if (!best || score < best.score) best = { score, den, c };
    }
    best ??= { den: 1, c: 1 };
    ms.denom = best.den; ms.cpl = best.c;
    delete ms.oldTotal;
  }
  if (!o.denoms.includes(ms.denom)) ms.denom = o.denoms.filter((x) => x <= ms.denom).pop() ?? o.denoms[0];
  if (!CPL.includes(ms.cpl)) ms.cpl = 1;
  if (o.lines && !o.lines.includes(ms.lines)) ms.lines = full;
  if (!o.lines) delete ms.lines;
  fit(d, ms);
  return ms;
}

// If the total is over $10, lower credits per line first, then lines.
export function fit(d, ms, keep) {
  const o = betOptions(d);
  while (totalCents(d, ms) > MAX_BET) {
    const ci = CPL.indexOf(ms.cpl), li = o.lines ? o.lines.indexOf(ms.lines) : -1;
    if (keep !== 'cpl' && ci > 0) ms.cpl = CPL[ci - 1];
    else if (keep !== 'lines' && li > 0) ms.lines = o.lines[li - 1];
    else if (ci > 0) ms.cpl = CPL[ci - 1];
    else if (li > 0) ms.lines = o.lines[li - 1];
    else break;
  }
}

// Would this choice fit under $10?
export function fits(d, ms, change) {
  return totalCents(d, { ...ms, ...change }) <= MAX_BET;
}
