// A tiny seeded random source (mulberry32). One seed, one stream: the
// same seed always deals the same waves, which is what makes the
// staged screenshot scenes repeatable.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    /** Next value in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** A value in [low, high). */
    range(low, high) {
      return low + this.next() * (high - low);
    },
    /** A whole number in [low, high], both ends included. */
    int(low, high) {
      return low + Math.floor(this.next() * (high - low + 1));
    },
    /** True with probability p. */
    chance(p) {
      return this.next() < p;
    },
    /** One item of a list, picked evenly. */
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
