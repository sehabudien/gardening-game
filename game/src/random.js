// Seeded randomness (mulberry32) so `?seed=N` replays the same season: the same
// weather, the same market and the same pest visits, every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh RNG from a seed, or from the clock when no seed is given. */
export function makeRng(seed) {
  const s = seed === undefined || seed === null ? (Math.random() * 0xffffffff) >>> 0 : seed >>> 0;
  return mulberry32(s);
}

/** Pick one of `items` with `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
