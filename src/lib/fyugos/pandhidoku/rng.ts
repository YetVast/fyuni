export interface SeededRng {
  next(): number;
  nextInt(maxExclusive: number): number;
  shuffle<T>(items: readonly T[]): T[];
}

/**
 * Hashes an arbitrary string seed into a non-zero 32-bit unsigned integer using FNV-1a.
 */
export function hashSeedToUint32(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0 || 0x6d2b79f5;
}

/**
 * Creates a deterministic Mulberry32 PRNG from a string or integer seed.
 */
export function createSeededRng(seed: string | number): SeededRng {
  let state = typeof seed === "number" ? seed >>> 0 || 0x6d2b79f5 : hashSeedToUint32(seed);

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new Error(`Invalid RNG upper bound: ${maxExclusive}`);
    }
    return Math.floor(next() * maxExclusive);
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(i + 1);
      const temp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = temp;
    }
    return copy;
  };

  return { next, nextInt, shuffle };
}

let seedCounter = 0;

/**
 * Generates an unpredictable local seed identifier for reproducible puzzle debugging.
 */
export function createPuzzleSeed(prefix = "pdk"): string {
  seedCounter += 1;
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    const bytes = new Uint32Array(2);
    cryptoApi.getRandomValues(bytes);
    const hex = `${bytes[0]!.toString(16).padStart(8, "0")}${bytes[1]!.toString(16).padStart(8, "0")}`;
    return `${prefix}-${hex}`;
  }
  const timePart = Date.now().toString(36);
  const randPart = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .padStart(6, "0");
  return `${prefix}-${timePart}-${seedCounter}-${randPart}`;
}
