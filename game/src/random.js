// Seeded randomness. Every run is reproducible from its seed string,
// which is what makes daily seeds and staged scenes deterministic.

// Hash any string into a 32-bit integer (FNV-1a style).
export function hashSeedString(text) {
  let hash = 0x811c9dc5;
  const str = String(text);
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// Mulberry32: tiny, fast, good enough distribution for a card game.
export function createRng(seedText) {
  let state = hashSeedString(seedText) || 0x9e3779b9;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float: nextFloat,
    // Inclusive integer in [min, max].
    int(min, max) {
      return min + Math.floor(nextFloat() * (max - min + 1));
    },
    chance(probability) {
      return nextFloat() < probability;
    },
    pick(list) {
      if (!list.length) return undefined;
      return list[Math.floor(nextFloat() * list.length)];
    },
    // Fisher-Yates on a copy; the input array is left untouched.
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(nextFloat() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
    // Pick n distinct items without replacement.
    sample(list, n) {
      return this.shuffle(list).slice(0, Math.min(n, list.length));
    },
  };
}

export function dailySeedText(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `brinebound-${y}-${m}-${d}`;
}
