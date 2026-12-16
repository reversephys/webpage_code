export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** FNV-1a. Stable across server and client, so a name always gets the same card. */
export const hash = (s: string): number => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
};

/** mulberry32: a small seeded generator for artwork that must not change between paints. */
export const rng = (seed: number) => (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Perceived lightness (0–1) of a `#rrggbb` colour. */
export const lum = (hex: string): number => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** `20261120…` → `2026.11.20` */
export const dotDate = (raw: string): string => `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)}`;
