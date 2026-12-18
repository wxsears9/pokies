// Everything is saved on this device (localStorage). Money is kept in whole cents.
const KEY = 'pokies-v1';
export const START_BALANCE = 100000; // $1,000
export const TOP_UP = 100000;
// Old saves picked a total bet from this list; it's only used to carry that bet over to the new bet panel.
const OLD_BETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10];
export const SPEEDS = { min: 0.25, max: 4 };

const noStats = () => ({ spins: 0, bet: 0, won: 0, best: 0, feats: 0, jackpots: 0, last: 0 });
function fresh() {
  return { v: 1, balance: START_BALANCE, muted: false, settings: { speed: 1, look: 'cabinet' }, machines: {}, stats: {}, topups: 0, created: Date.now() };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return s;
  } catch { /* start fresh */ }
  return fresh();
}
let S = load();

export const store = {
  get balance() { return S.balance; },
  set balance(c) { S.balance = Math.round(c); },
  get muted() { return S.muted; },
  set muted(v) { S.muted = !!v; this.save(); },
  get topups() { return S.topups; },
  get settings() { return (S.settings ??= { speed: 1, look: 'cabinet' }); },
  setSetting(k, v) { this.settings[k] = v; this.save(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or private mode */ } },
  // Per machine: denomination (cents), lines played, credits bet per line, jackpot levels, gamble history.
  machine(id) {
    const ms = (S.machines[id] ??= { jpc: {} });
    if (ms.bet != null && ms.denom == null) { ms.oldTotal = Math.round(OLD_BETS[ms.bet] * 100); delete ms.bet; }
    return ms;
  },
  stat(id) { return (S.stats[id] ??= noStats()); },
  get featureMode() { return (S.fmode ??= { on: false, n: 5, balance: START_BALANCE, jpc: {} }); },
  // What a machine plays with: the credit, jackpot levels and stats. In feature mode all three are separate, and the
  // stats are thrown away. A machine keeps the wallet it opened with, so a spin always settles where it was paid from.
  wallet(feature = this.featureMode.on) {
    if (!feature) return {
      feature: 0,
      get balance() { return store.balance; },
      set balance(c) { store.balance = c; },
      stat: (id) => store.stat(id),
      jpc: (id) => (store.machine(id).jpc ??= {}),
      topUp: () => store.topUp(),
    };
    return {
      feature: this.featureMode.n,
      get balance() { return store.featureMode.balance; },
      set balance(c) { store.featureMode.balance = Math.round(c); },
      stat: () => noStats(),
      jpc: (id) => (store.featureMode.jpc[id] ??= {}),
      topUp: () => { store.featureMode.balance += TOP_UP; store.save(); },
    };
  },
  allStats() { return S.stats; },
  topUp() { S.balance += TOP_UP; S.topups++; this.save(); },
  resetStats() { S.stats = {}; S.topups = 0; this.save(); },
  resetAll() { const { muted, settings } = S; S = fresh(); S.muted = muted; if (settings) S.settings = settings; this.save(); },
};

export const fmt = (cents) => {
  const neg = cents < 0;
  const s = (Math.abs(cents) / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (neg ? '-$' : '$') + s;
};
// Short form for symbols and wheel segments: $2.50, $25, $1.2K
export const fmtShort = (cents) => {
  const d = cents / 100;
  if (d >= 10000) return '$' + (d / 1000).toFixed(d >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K';
  if (d >= 100 || Number.isInteger(d)) return '$' + Math.round(d).toLocaleString('en-AU');
  return '$' + d.toFixed(2);
};
