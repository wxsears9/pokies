// The machines. Every machine here is an original design: its own name, theme and art,
// built on the same kinds of mechanics that are popular in Australian pubs/clubs and in Vegas.
//
// Jackpots: seed = what each was tuned at, in multiples of the bet. cr / usd = its real amount, the way the
// Lightning Link and Dragon Link family show them: MINI 1,000 credits and MINOR 5,000 credits (so $10 and $50 at 1c,
// $20 and $100 at 2c), MAJOR from $500 and GRAND from $10,000 (both grow by `rate` × each bet). See jackpotCtx().
// Pays are in credits for a 1-credit line bet (betCredits = credits in one total bet), the way real
// paytables are written. Feature prize values and jackpots are in multiples of the total bet.
// tools/simulate.mjs plays millions of spins per machine and writes tuning.js so that each machine
// returns its target RTP (return to player).

const CARDS = {
  A: { card: 'A', pays: { 3: 10, 4: 40, 5: 125 } },
  K: { card: 'K', pays: { 3: 10, 4: 40, 5: 125 } },
  Q: { card: 'Q', pays: { 3: 5, 4: 25, 5: 100 } },
  J: { card: 'J', pays: { 3: 5, 4: 25, 5: 100 } },
  T: { card: '10', pays: { 3: 5, 4: 20, 5: 100 } },
  N: { card: '9', pays: { 3: 5, 4: 20, 5: 100 } },
};
const cards = (ids, pays) => Object.fromEntries(ids.map((id) => [id, { ...CARDS[id], ...(pays ? { pays: pays[id] } : {}) }]));
const CARD_W = { A: 8, K: 8, Q: 9, J: 9, T: 10, N: 10 };
const CARD_W5 = { A: 9, K: 9, Q: 10, J: 10, T: 11 };
// Heavier low cards and more wilds give the ~35% win rate of real multi-line pokies.
const CARD_HI = { A: 12, K: 12, Q: 13, J: 13, T: 14 };

export const FAMILIES = [
  { id: 'link', name: 'Hold & Spin', blurb: 'Lock the cash symbols, 3 respins, fill the screen for the Grand' },
  { id: 'collect', name: 'Aussie Collect Features', blurb: 'Collectors, boards and growing zones' },
  { id: 'ways', name: 'Ways & Free Games', blurb: '243 / 1024 ways, multiplier wilds, free games' },
  { id: 'wheel', name: 'Wheel Bonus', blurb: 'Land the trigger, spin the big wheel' },
  { id: 'classic', name: 'Classic Vegas', blurb: 'Sevens, bars and multiplier wilds' },
];

export const MACHINES = [
  // ───────────────────────────── HOLD & SPIN ─────────────────────────────
  // like = the well-known machine each one plays like (names, themes and art here are original)
  {
    id: 'opal', family: 'link', name: 'Thunder Opal', icon: '⚡', like: 'Lightning Link',
    tagline: '6 opals start the Hold & Spin. 3 respins, reset with every new opal.',
    theme: { bg1: '#140b33', bg2: '#3b1a78', accent: '#5ef0ff', accent2: '#c77dff', frame: '#7c5cff' },
    rtp: 0.900, vol: 4, featShare: 0.48,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 25 }, betCredits: 25,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '⛈️' },
      KA: { e: '🦘', pays: { 3: 40, 4: 150, 5: 600 } },
      CR: { e: '🐊', pays: { 3: 30, 4: 100, 5: 400 } },
      KO: { e: '🐨', pays: { 3: 25, 4: 75, 5: 250 } },
      BI: { e: '🦜', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      O: { kind: 'orb', orb: 'opal', valued: 'holdspin' },
    },
    strips: {
      base: { W: [0, 8, 8, 8, 8], KA: 3, CR: 3, KO: 4, BI: 4, ...CARD_HI, O: 6 },
      stacks: { O: 3, KA: 3 },
    },
    features: [{
      type: 'holdspin', sym: 'O', trigger: 6, spins: 3, pLand: 0.075, decay: 0.82,
      values: [[0.5, 22], [1, 24], [1.5, 14], [2, 12], [2.5, 8], [3, 6], [4, 4], [5, 4], [8, 2], [10, 1.5], [15, 0.6],
        ['mini', 2], ['minor', 0.6], ['major', 0.08]],
    }],
    jackpots: { grand: { usd: 10000, seed: 1000, rate: 0.002 }, major: { usd: 500, seed: 100, rate: 0.004 }, minor: { cr: 5000, seed: 25 }, mini: { cr: 1000, seed: 10 } },
  },
  {
    id: 'koi', family: 'link', name: 'Golden Koi', icon: '🎏', like: 'Dragon Link',
    tagline: '50 lines. Gold coins lock in place, and a Golden Koi doubles every coin.',
    theme: { bg1: '#3a0606', bg2: '#8a1010', accent: '#ffd166', accent2: '#ff7b54', frame: '#e0a526' },
    rtp: 0.886, vol: 5, featShare: 0.46,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 50 }, betCredits: 50,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🎏' },
      EN: { e: '🧧', pays: { 3: 40, 4: 150, 5: 750 } },
      LA: { e: '🏮', pays: { 3: 30, 4: 100, 5: 400 } },
      FA: { e: '🪭', pays: { 3: 25, 4: 80, 5: 250 } },
      CH: { e: '🎐', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      O: { kind: 'orb', orb: 'coin', valued: 'holdspin' },
      S: { kind: 'scatter', e: '🌸' },
    },
    strips: {
      base: { W: [0, 7, 7, 7, 7], EN: 3, LA: 3, FA: 4, CH: 4, ...CARD_HI, O: 6, S: [0, 4, 3, 4, 0] },
      free: { W: [0, 7, 7, 7, 7], EN: 3, LA: 3, FA: 4, CH: 4, ...CARD_HI, O: 16, S: [0, 4, 3, 4, 0] },
      stacks: { O: 3, EN: 2 },
    },
    scatter: { sym: 'S', pays: { 3: 2 } },
    features: [
      {
        type: 'holdspin', sym: 'O', trigger: 6, spins: 3, pLand: 0.07, decay: 0.86,
        values: [[0.5, 20], [1, 24], [2, 14], [3, 9], [5, 6], [8, 3], [10, 2], [20, 0.6], ['mini', 2], ['minor', 0.6], ['major', 0.1]],
        extra: [['x2', 0.7]],
      },
      { type: 'freespins', sym: 'S', awards: { 3: 6 }, retrig: false, strips: 'free', note: 'More gold coins land during free games' },
    ],
    jackpots: { grand: { usd: 10000, seed: 2000, rate: 0.002 }, major: { usd: 500, seed: 250, rate: 0.004 }, minor: { cr: 5000, seed: 50 }, mini: { cr: 1000, seed: 15 } },
  },
  {
    id: 'volcano', family: 'link', name: 'Volcano Cash', icon: '🌋', like: 'Lightning Link',
    tagline: '5×4 reels, 40 lines. Lava balls lock on. Fill all 20 for the Grand.',
    theme: { bg1: '#1a0a00', bg2: '#6b1d00', accent: '#ffb703', accent2: '#ff4d00', frame: '#ff7b00' },
    rtp: 0.921, vol: 3, featShare: 0.40,
    reels: 5, rows: 4, pay: { type: 'lines', lines: 40 }, betCredits: 40,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🌋' },
      TU: { e: '🐢', pays: { 3: 40, 4: 150, 5: 500 } },
      FL: { e: '🦩', pays: { 3: 30, 4: 100, 5: 300 } },
      PI: { e: '🍍', pays: { 3: 20, 4: 60, 5: 200 } },
      HI: { e: '🌺', pays: { 3: 15, 4: 50, 5: 150 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      O: { kind: 'orb', orb: 'lava', valued: 'holdspin' },
    },
    strips: {
      base: { W: [0, 3, 3, 3, 3], TU: 4, FL: 5, PI: 6, HI: 6, A: 9, K: 9, Q: 10, J: 10, T: 11, O: 4 },
      stacks: { O: 3, TU: 2 },
    },
    features: [{
      type: 'holdspin', sym: 'O', trigger: 6, spins: 3, pLand: 0.06, decay: 0.9,
      values: [[0.25, 15], [0.5, 25], [1, 25], [1.5, 12], [2, 10], [3, 6], [5, 3], [10, 1], ['mini', 1.5], ['minor', 0.4], ['major', 0.05]],
    }],
    jackpots: { grand: { usd: 10000, seed: 500, rate: 0.002 }, major: { usd: 500, seed: 75, rate: 0.003 }, minor: { cr: 5000, seed: 20 }, mini: { cr: 1000, seed: 5 } },
  },

  // ───────────────────────────── AUSSIE COLLECT ─────────────────────────────
  {
    id: 'rhino', family: 'collect', name: 'Rhino Rampage', icon: '🦏', like: 'Bull Rush',
    tagline: '6 rhinos start the Rampage. Every new rhino collects every prize on screen.',
    theme: { bg1: '#1d1205', bg2: '#6b4a12', accent: '#ffd23f', accent2: '#ee6c4d', frame: '#c9a227' },
    rtp: 0.880, vol: 5, featShare: 0.50,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 25 }, betCredits: 25,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🌍' },
      LI: { e: '🦁', pays: { 3: 40, 4: 150, 5: 600 } },
      GI: { e: '🦒', pays: { 3: 30, 4: 100, 5: 400 } },
      ZE: { e: '🦓', pays: { 3: 25, 4: 75, 5: 250 } },
      HI: { e: '🦛', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      R: { kind: 'bonus', e: '🦏' },
      S: { kind: 'scatter', e: '🥁' },
    },
    strips: {
      base: { W: [0, 7, 7, 7, 7], LI: 3, GI: 3, ZE: 4, HI: 4, ...CARD_HI, R: 6, S: [4, 3, 4, 0, 0] },
      free: { W: [0, 7, 7, 7, 7], LI: 3, GI: 3, ZE: 4, HI: 4, ...CARD_HI, R: 15, S: [4, 3, 4, 0, 0] },
      stacks: { R: 3, LI: 2 },
    },
    scatter: { sym: 'S', pays: { 3: 3 } },
    features: [
      {
        type: 'rush', sym: 'R', trigger: 6, fsTrigger: 5, spins: 3, pLand: 0.05, decay: 0.92,
        values: [[0.2, 25], [0.4, 25], [0.6, 15], [0.8, 10], [1, 10], [1.5, 5], [2, 4], [3, 2], [5, 1], ['mini', 1.2], ['minor', 0.35], ['major', 0.05]],
      },
      { type: 'freespins', sym: 'S', awards: { 3: 5 }, retrig: true, strips: 'free', note: 'More rhinos land, and 5 rhinos start the Rampage' },
    ],
    jackpots: { grand: { usd: 10000, seed: 2000, rate: 0.002 }, major: { usd: 500, seed: 100, rate: 0.003 }, minor: { cr: 5000, seed: 25 }, mini: { cr: 1000, seed: 10 } },
  },
  {
    id: 'cosmic', family: 'collect', name: 'Cosmic Collector', icon: '🪐', like: 'Fortune Hearts',
    tagline: 'Stars fill a 12-spot board. Boosters multiply whole rows. Fill it for the Grand.',
    theme: { bg1: '#04061a', bg2: '#16215c', accent: '#ffe66d', accent2: '#ff5fa2', frame: '#4f6bff' },
    rtp: 0.891, vol: 5, featShare: 0.46,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 25 }, betCredits: 25,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🪐' },
      RO: { e: '🚀', pays: { 3: 40, 4: 150, 5: 600 } },
      AL: { e: '👽', pays: { 3: 30, 4: 100, 5: 400 } },
      UF: { e: '🛸', pays: { 3: 25, 4: 75, 5: 250 } },
      MO: { e: '🌙', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      ST: { kind: 'bonus', e: '⭐' },
      S: { kind: 'scatter', e: '☄️' },
    },
    strips: {
      base: { W: [0, 7, 7, 7, 7], RO: 3, AL: 3, UF: 4, MO: 4, ...CARD_HI, ST: 8, S: [0, 4, 3, 4, 0] },
      free: { W: [0, 7, 7, 7, 7], RO: 3, AL: 3, UF: 4, MO: 4, ...CARD_HI, ST: 15, S: [0, 4, 3, 4, 0] },
      stacks: { ST: 2, RO: 2 },
    },
    scatter: { sym: 'S', pays: { 3: 3 } },
    features: [
      {
        type: 'board', sym: 'ST', trigger: 6, fsTrigger: 5, mystery: { min: 3, p: 0.012 }, spins: 3,
        pStar: 0.065, pBoost: 0.05, decay: 0.5,
        values: [[0.25, 20], [0.5, 25], [0.75, 15], [1, 14], [1.5, 8], [2, 6], [3, 3], [5, 1.5], ['maxi', 0.03]],
        boosts: [['x2', 10], ['x3', 5], ['x5', 2], ['mini', 3], ['minor', 1], ['major', 0.2]],
      },
      { type: 'freespins', sym: 'S', awards: { 3: 5 }, retrig: false, strips: 'free', note: 'More stars land, and 5 stars start the Star Board' },
    ],
    jackpots: { grand: { usd: 10000, seed: 1500, rate: 0.002 }, maxi: { usd: 2000, seed: 500 }, major: { usd: 500, seed: 150, rate: 0.003 }, minor: { cr: 5000, seed: 30 }, mini: { cr: 1000, seed: 10 } },
  },
  {
    id: 'kraken', family: 'collect', name: 'Kraken Cash Zone', icon: '🐙', like: 'Mo\' Mummy',
    tagline: 'The Kraken grabs every coin. Kraken + emerald opens the growing Cash Zone.',
    theme: { bg1: '#011f26', bg2: '#03505e', accent: '#43f5a8', accent2: '#ffcf56', frame: '#19a7a0' },
    rtp: 0.895, vol: 4, featShare: 0.44,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 25 }, betCredits: 25,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🏴‍☠️' },
      SH: { e: '⛵', pays: { 3: 40, 4: 150, 5: 600 } },
      CO: { e: '🧭', pays: { 3: 30, 4: 100, 5: 400 } },
      AN: { e: '⚓', pays: { 3: 25, 4: 75, 5: 250 } },
      SW: { e: '🗡️', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      K: { kind: 'collector', e: '🐙' },
      C: { kind: 'orb', orb: 'gold', valued: 'collect' },
      G: { kind: 'gem', e: '💎', cls: 'emerald' },
      S: { kind: 'scatter', e: '🗺️' },
    },
    strips: {
      base: { W: [0, 3, 3, 3, 3], SH: 3, CO: 4, AN: 5, SW: 5, ...CARD_W5, K: [2, 0, 0, 0, 0], C: [0, 5, 5, 5, 5], G: [0, 1, 1, 1, 0], S: [0, 2, 2, 2, 0] },
      free: { W: [0, 3, 3, 3, 3], SH: 3, CO: 4, AN: 5, SW: 5, ...CARD_W5, K: [7, 0, 0, 0, 0], C: [0, 6, 6, 6, 6], G: [0, 1, 1, 1, 0], S: [0, 2, 2, 2, 0] },
      stacks: {},
    },
    scatter: { sym: 'S', pays: { 3: 2 } },
    features: [
      {
        type: 'collect', collector: 'K', coin: 'C',
        values: [[0.2, 20], [0.4, 20], [0.6, 12], [0.8, 10], [1, 10], [2, 6], [3, 3], [5, 1.5], ['mini', 0.6], ['minor', 0.15]],
      },
      {
        type: 'zone', collector: 'K', gem: 'G', size: 5, start: 2, spins: 3, pCoin: 0.16, pGem: 0.018,
        values: [[0.5, 20], [1, 20], [1.5, 12], [2, 10], [3, 10], [5, 6], [8, 3], [15, 1.5], ['mini', 1], ['minor', 0.3], ['major', 0.04]],
      },
      { type: 'match3', p: 0.0015, odds: [['mini', 62], ['minor', 28], ['major', 8.5], ['grand', 1.5]] },
      { type: 'freespins', sym: 'S', awards: { 3: 8 }, retrig: false, strips: 'free', note: 'The Kraken shows up far more often' },
    ],
    jackpots: { grand: { usd: 10000, seed: 1500, rate: 0.002 }, major: { usd: 500, seed: 200, rate: 0.003 }, minor: { cr: 5000, seed: 30 }, mini: { cr: 1000, seed: 10 } },
  },

  // ───────────────────────────── WAYS & FREE GAMES ─────────────────────────────
  {
    id: 'stallion', family: 'ways', name: 'Wild Stallion', icon: '🐎', like: 'Buffalo',
    tagline: '1024 ways. Sunset wilds become ×2 or ×3 in free games, and they multiply together.',
    theme: { bg1: '#2b0f02', bg2: '#a8430d', accent: '#ffcf70', accent2: '#ff6b35', frame: '#d9822b' },
    rtp: 0.930, vol: 4, featShare: 0,
    reels: 5, rows: 4, pay: { type: 'ways' }, betCredits: 40,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🌅' },
      HO: { e: '🐎', pays: { 3: 20, 4: 50, 5: 150 } },
      EA: { e: '🦅', pays: { 3: 15, 4: 40, 5: 100 } },
      WO: { e: '🐺', pays: { 3: 10, 4: 30, 5: 80 } },
      DE: { e: '🦌', pays: { 3: 10, 4: 25, 5: 60 } },
      BE: { e: '🐻', pays: { 3: 8, 4: 20, 5: 50 } },
      ...cards(['A', 'K', 'Q', 'J', 'T', 'N'], {
        A: { 3: 5, 4: 10, 5: 30 }, K: { 3: 5, 4: 10, 5: 30 }, Q: { 3: 5, 4: 10, 5: 25 },
        J: { 3: 5, 4: 10, 5: 25 }, T: { 3: 5, 4: 10, 5: 20 }, N: { 3: 5, 4: 10, 5: 20 },
      }),
      S: { kind: 'scatter', e: '🪙' },
    },
    strips: {
      base: { W: [0, 4, 4, 4, 0], HO: 8, EA: 6, WO: 6, DE: 6, BE: 7, ...CARD_W, S: 2 },
      stacks: { HO: 4, EA: 3, WO: 3, DE: 2, BE: 2 },
    },
    scatter: { sym: 'S', pays: { 3: 2, 4: 10, 5: 50 } },
    features: [{
      type: 'freespins', sym: 'S', awards: { 3: 8, 4: 15, 5: 20 }, retrig: true,
      wildMult: [[2, 3], [3, 1]], note: 'Wilds are ×2 or ×3, and two wilds in a win multiply each other',
    }],
    jackpots: {},
  },
  {
    id: 'panda', family: 'ways', name: 'Lucky Panda', icon: '🐼', like: 'Choy Sun Doa',
    tagline: '243 ways. 3 fortune cookies let you pick your free games: more spins or bigger wilds.',
    theme: { bg1: '#05200f', bg2: '#0f5a2c', accent: '#ffd700', accent2: '#ff4d4d', frame: '#2fbf71' },
    rtp: 0.912, vol: 4, featShare: 0,
    reels: 5, rows: 3, pay: { type: 'ways' }, betCredits: 25,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🐼' },
      TI: { e: '🐅', pays: { 3: 25, 4: 60, 5: 200 } },
      PE: { e: '🦚', pays: { 3: 20, 4: 50, 5: 150 } },
      PH: { e: '🍑', pays: { 3: 15, 4: 40, 5: 100 } },
      BA: { e: '🎋', pays: { 3: 10, 4: 30, 5: 80 } },
      LO: { e: '🪷', pays: { 3: 10, 4: 25, 5: 60 } },
      ...cards(['A', 'K', 'Q', 'J', 'T'], {
        A: { 3: 5, 4: 15, 5: 40 }, K: { 3: 5, 4: 15, 5: 40 }, Q: { 3: 5, 4: 10, 5: 30 },
        J: { 3: 5, 4: 10, 5: 30 }, T: { 3: 5, 4: 10, 5: 25 },
      }),
      S: { kind: 'scatter', e: '🥠' },
    },
    strips: {
      base: { W: [0, 5, 5, 5, 0], TI: 3, PE: 4, PH: 4, BA: 5, LO: 5, A: 8, K: 8, Q: 9, J: 9, T: 10, S: [3, 4, 3, 0, 0] },
      stacks: { TI: 2 },
    },
    scatter: { sym: 'S', pays: { 3: 2 } },
    features: [{
      type: 'freespins', sym: 'S', awards: { 3: 0 }, retrig: true,
      choice: [
        { spins: 20, mults: [2, 3, 5] },
        { spins: 15, mults: [3, 4, 5] },
        { spins: 10, mults: [5, 6, 8] },
        { spins: 7, mults: [8, 10, 12] },
        { spins: 4, mults: [12, 15, 20] },
      ],
      note: 'Every win with a wild is multiplied by the wild multiplier for that spin',
    }],
    jackpots: {},
  },
  {
    id: 'reef', family: 'ways', name: 'Reef Riches', icon: '🧜‍♀️', like: 'Queen of the Nile',
    tagline: 'Classic 25-line pokie. The mermaid substitutes and doubles. 15 free games, all wins ×3.',
    theme: { bg1: '#001a33', bg2: '#004c7a', accent: '#7ae7ff', accent2: '#ffb4a2', frame: '#2b9eb3' },
    rtp: 0.913, vol: 3, featShare: 0,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 25 }, betCredits: 25,
    wild: 'W', wildMult: { mode: 'once', v: 2 },
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🧜‍♀️', pays: { 2: 10, 3: 200, 4: 2000, 5: 5000 } },
      OC: { e: '🐙', pays: { 2: 2, 3: 100, 4: 400, 5: 750 } },
      SH: { e: '🦈', pays: { 2: 2, 3: 50, 4: 200, 5: 500 } },
      PU: { e: '🐡', pays: { 3: 30, 4: 100, 5: 300 } },
      CB: { e: '🦀', pays: { 3: 25, 4: 80, 5: 250 } },
      FI: { e: '🐠', pays: { 3: 20, 4: 60, 5: 200 } },
      ...cards(['A', 'K', 'Q', 'J', 'T', 'N'], {
        A: { 3: 10, 4: 40, 5: 125 }, K: { 3: 10, 4: 40, 5: 125 }, Q: { 3: 5, 4: 25, 5: 100 },
        J: { 3: 5, 4: 25, 5: 100 }, T: { 3: 5, 4: 20, 5: 100 }, N: { 2: 2, 3: 5, 4: 20, 5: 100 },
      }),
      S: { kind: 'scatter', e: '🐚' },
    },
    strips: {
      base: { W: [2, 2, 2, 2, 2], OC: 3, SH: 4, PU: 5, CB: 5, FI: 6, ...CARD_W, S: 2 },
      stacks: {},
    },
    scatter: { sym: 'S', pays: { 2: 1, 3: 5, 4: 20, 5: 100 } },
    features: [{ type: 'freespins', sym: 'S', awards: { 3: 15, 4: 15, 5: 15 }, retrig: true, mult: 3, note: 'All wins are tripled' }],
    jackpots: {},
  },

  // ───────────────────────────── WHEEL BONUS ─────────────────────────────
  {
    id: 'neon', family: 'wheel', name: 'Neon Prize Wheel', icon: '🎡', like: 'Wheel of Fortune',
    tagline: '3-reel classic. SPIN on the third reel\'s payline spins the big wheel.',
    theme: { bg1: '#0d0221', bg2: '#2a0a52', accent: '#ff2a6d', accent2: '#05d9e8', frame: '#d1f7ff' },
    rtp: 0.910, vol: 3, featShare: 0.38,
    reels: 3, rows: 3, pay: { type: 'classic', lines: 1 }, betCredits: 1,
    wild: 'W', wildMult: { mode: 'each', v: 2 },
    symbols: {
      W: { kind: 'wild', t: '2×', gem: 'star' },
      B7: { seven: 'blue', pays: {} },
      B3: { bar: 3 }, B2: { bar: 2 }, B1: { bar: 1 },
      P: { kind: 'trigger', spin: true },
      _: { kind: 'blank' },
    },
    rules: [
      { all: ['W'], pay: 1000 }, { all: ['B7'], pay: 100 }, { all: ['B3'], pay: 50 }, { all: ['B2'], pay: 25 },
      { all: ['B1'], pay: 10 }, { all: ['B1', 'B2', 'B3'], pay: 5 },
      { count: 2, of: ['W'], pay: 10, mult: false }, { count: 1, of: ['W'], pay: 2, mult: false },
    ],
    strips: {
      base: [
        { W: 2, B7: 3, B3: 4, B2: 5, B1: 6, _: 20 },
        { W: 2, B7: 3, B3: 4, B2: 5, B1: 6, _: 20 },
        { W: 2, B7: 3, B3: 4, B2: 5, B1: 6, P: 1, _: 60 },
      ],
      stacks: {},
    },
    features: [{
      type: 'wheel', trigger: { sym: 'P', reel: 2, row: 1 },
      segs: [[25, 10], [50, 6], [30, 10], [100, 3], [40, 9], [75, 4], [35, 10], [250, 1], [45, 8], [60, 6],
        [150, 2], [55, 7], ['major', 0.5], [65, 6], [80, 4], [500, 0.4], [70, 5], [200, 1.5], [90, 3], ['grand', 0.06]],
    }],
    jackpots: { grand: { usd: 10000, seed: 1000, rate: 0.002 }, major: { usd: 500, seed: 200, rate: 0.003 } },
  },
  {
    id: 'carnival', family: 'wheel', name: 'Carnival Wheel', icon: '🎪', like: 'Wheel of Fortune',
    tagline: '3 wheels on reels 2–4 spin the prize wheel: cash, free games, jackpots, or the outer wheel.',
    theme: { bg1: '#2b0016', bg2: '#7a0c3a', accent: '#ffd400', accent2: '#00e0ff', frame: '#ff4fa3' },
    rtp: 0.928, vol: 3, featShare: 0.30,
    reels: 5, rows: 3, pay: { type: 'lines', lines: 20 }, betCredits: 20,
    wild: 'W', wildMult: null,
    symbols: {
      W: { kind: 'wild', t: 'WILD', sub: '🤡' },
      EL: { e: '🐘', pays: { 3: 40, 4: 150, 5: 500 } },
      CA: { e: '🎠', pays: { 3: 30, 4: 100, 5: 300 } },
      PO: { e: '🍿', pays: { 3: 20, 4: 60, 5: 200 } },
      BA: { e: '🎈', pays: { 3: 15, 4: 50, 5: 150 } },
      TI: { e: '🎟️', pays: { 3: 15, 4: 40, 5: 125 } },
      ...cards(['A', 'K', 'Q', 'J', 'T']),
      E: { kind: 'scatter', e: '🎡' },
    },
    strips: {
      base: { W: [0, 7, 7, 7, 7], EL: 3, CA: 3, PO: 4, BA: 4, TI: 4, ...CARD_HI, E: [0, 6, 6, 6, 0] },
      stacks: { EL: 2 },
    },
    features: [{
      type: 'wheel', trigger: { sym: 'E', count: 3 },
      segs: [[5, 10], [10, 9], ['fs8', 4], [15, 7], ['mini', 4], [20, 6], [8, 10], ['up', 3.5], [12, 8], ['fs12', 2],
        [25, 5], ['minor', 2], [30, 4], [10, 9], ['up', 3.5], [50, 2]],
      outer: [[50, 10], [75, 8], [100, 6], ['major', 2.5], [150, 4], [60, 9], [200, 3], ['grand', 0.25], [80, 7], [250, 2], [120, 5], [500, 0.8]],
      fs: { mult: 2, retrig: false },
    }],
    jackpots: { grand: { usd: 10000, seed: 1000, rate: 0.002 }, major: { usd: 500, seed: 100, rate: 0.003 }, minor: { cr: 5000, seed: 25 }, mini: { cr: 1000, seed: 10 } },
  },

  // ───────────────────────────── CLASSIC VEGAS ─────────────────────────────
  {
    id: 'sapphire', family: 'classic', name: 'Sapphire Sevens', icon: '💎', like: 'Double Diamond',
    tagline: '1 line. Sapphire wilds double a win, and two of them make it ×4.',
    theme: { bg1: '#030b26', bg2: '#0b2a6b', accent: '#8fd3ff', accent2: '#ff4d6d', frame: '#b8c7ff' },
    rtp: 0.920, vol: 2, featShare: 0,
    reels: 3, rows: 3, pay: { type: 'classic', lines: 1 }, betCredits: 1,
    wild: 'W', wildMult: { mode: 'each', v: 2 },
    symbols: {
      W: { kind: 'wild', t: '2×', gem: 'sapphire' },
      S7: { seven: 'red' },
      B3: { bar: 3 }, B2: { bar: 2 }, B1: { bar: 1 },
      CH: { e: '🍒' },
      _: { kind: 'blank' },
    },
    rules: [
      { all: ['W'], pay: 1000 }, { all: ['S7'], pay: 80 }, { all: ['B3'], pay: 40 }, { all: ['B2'], pay: 25 },
      { all: ['B1'], pay: 10 }, { all: ['B1', 'B2', 'B3'], pay: 5 }, { all: ['CH'], pay: 10 },
      { count: 2, of: ['CH'], left: true, pay: 5 }, { count: 1, of: ['CH'], left: true, pay: 2 },
    ],
    strips: {
      base: [
        { W: 2, S7: 3, B3: 4, B2: 5, B1: 6, CH: 3, _: 23 },
        { W: 2, S7: 3, B3: 4, B2: 5, B1: 6, CH: 3, _: 23 },
        { W: 2, S7: 3, B3: 4, B2: 5, B1: 6, CH: 3, _: 23 },
      ],
      stacks: {},
    },
    features: [],
    jackpots: {},
  },
  {
    id: 'ruby', family: 'classic', name: 'Triple Ruby', icon: '♦️', like: 'Triple Diamond',
    tagline: '1 line. Ruby wilds triple a win. Two of them make it ×9.',
    theme: { bg1: '#1f0008', bg2: '#5c0016', accent: '#ff5c7a', accent2: '#ffd166', frame: '#ff8fa3' },
    rtp: 0.900, vol: 3, featShare: 0,
    reels: 3, rows: 3, pay: { type: 'classic', lines: 1 }, betCredits: 1,
    wild: 'W', wildMult: { mode: 'each', v: 3 },
    symbols: {
      W: { kind: 'wild', t: '3×', gem: 'ruby' },
      G7: { seven: 'gold' },
      B3: { bar: 3 }, B2: { bar: 2 }, B1: { bar: 1 },
      _: { kind: 'blank' },
    },
    rules: [
      { all: ['W'], pay: 1200 }, { all: ['G7'], pay: 100 }, { all: ['B3'], pay: 40 }, { all: ['B2'], pay: 20 },
      { all: ['B1'], pay: 10 }, { all: ['B1', 'B2', 'B3'], pay: 5 },
      { count: 2, of: ['W'], pay: 10, mult: false }, { count: 1, of: ['W'], pay: 2, mult: false },
    ],
    strips: {
      base: [
        { W: 1, G7: 3, B3: 4, B2: 5, B1: 7, _: 21 },
        { W: 1, G7: 3, B3: 4, B2: 5, B1: 7, _: 21 },
        { W: 1, G7: 3, B3: 4, B2: 5, B1: 7, _: 21 },
      ],
      stacks: {},
    },
    features: [],
    jackpots: {},
  },
  {
    id: 'fruit', family: 'classic', name: 'Cherry Bells', icon: '🍒', like: 'an old fruit machine',
    tagline: 'Old-school fruit machine. 3×3, 5 lines, lots of small wins.',
    theme: { bg1: '#1a0d00', bg2: '#5c3300', accent: '#ffe14d', accent2: '#ff3b3b', frame: '#f2b33d' },
    rtp: 0.940, vol: 1, featShare: 0,
    reels: 3, rows: 3, pay: { type: 'classic', lines: 5 }, betCredits: 5,
    wild: null, wildMult: null,
    symbols: {
      S7: { seven: 'red' },
      BR: { bar: 1 },
      BE: { e: '🔔' }, ME: { e: '🍉' }, GR: { e: '🍇' }, OR: { e: '🍊' }, LE: { e: '🍋' }, CH: { e: '🍒' },
      ST: { kind: 'scatter', e: '⭐' },
    },
    rules: [
      { all: ['S7'], pay: 250 }, { all: ['BR'], pay: 100 }, { all: ['BE'], pay: 50 }, { all: ['ME'], pay: 30 },
      { all: ['GR'], pay: 20 }, { all: ['OR'], pay: 15 }, { all: ['LE'], pay: 10 }, { all: ['CH'], pay: 10 },
      { count: 2, of: ['CH'], left: true, pay: 3 }, { count: 1, of: ['CH'], left: true, pay: 1 },
    ],
    strips: {
      base: [
        { S7: 2, BR: 3, BE: 4, ME: 5, GR: 6, OR: 7, LE: 8, CH: 8, ST: 2 },
        { S7: 2, BR: 3, BE: 4, ME: 5, GR: 6, OR: 7, LE: 8, CH: 7, ST: 2 },
        { S7: 2, BR: 3, BE: 4, ME: 5, GR: 6, OR: 7, LE: 8, CH: 7, ST: 2 },
      ],
      stacks: {},
    },
    scatter: { sym: 'ST', pays: { 3: 10 } },
    features: [],
    jackpots: {},
  },
];
