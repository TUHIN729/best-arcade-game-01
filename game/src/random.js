// Emberlight — a tiny seeded random source so a screenshot scene staged
// from a seed always plays out the same way.
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    // Next float in [0, 1).
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    // Next float in [min, max).
    range(min, max) {
      return min + this.next() * (max - min);
    },
    // Pick one entry of a list.
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
