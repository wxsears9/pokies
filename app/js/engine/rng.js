// Random numbers. The app uses the browser's crypto generator (like a real machine's certified RNG);
// the simulator uses a fast seeded one so runs can be repeated.

function api(next) {
  return {
    r: next,                                   // float in [0, 1)
    int: (n) => Math.floor(next() * n),        // integer in [0, n)
    chance: (p) => next() < p,
  };
}

export function cryptoRng() {
  const buf = new Uint32Array(512);
  let i = buf.length;
  const u32 = () => {
    if (i >= buf.length) { crypto.getRandomValues(buf); i = 0; }
    return buf[i++];
  };
  // 53 bits of randomness per float
  return api(() => ((u32() >>> 5) * 67108864 + (u32() >>> 6)) / 9007199254740992);
}

// sfc32: small, fast and statistically solid
export function seededRng(seed = 1) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = seed >>> 0;
  const next32 = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return t >>> 0;
  };
  for (let k = 0; k < 15; k++) next32();
  return api(() => next32() / 4294967296);
}

export function hashSeed(str) {
  let h = 2166136261;
  for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
