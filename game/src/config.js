// Floodlight Strikers — shared constants: pitch geometry, kits, match tuning.
export const W = 1280, H = 720;
export const PITCH = { x: 90, y: 92, w: 1100, h: 540 };
export const GOAL_H = 132, GOAL_D = 34;
export const MATCH_SECONDS = 150;           // real seconds for a full match
export const TEAMS = [
  { name: 'EMBER', short: 'EMB', shirt: '#e63b2e', shirt2: '#b91f14', shorts: '#1c1c22', socks: '#e63b2e', skin: ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'] },
  { name: 'TIDE', short: 'TID', shirt: '#2470e0', shirt2: '#144a9e', shorts: '#f4f6f8', socks: '#2470e0', skin: ['#ffdbac', '#e0ac69', '#a0662c', '#f2c79b'] },
];
// 7-a-side formation, normalized pitch coords for the team attacking right.
export const FORMATION = [
  { role: 'GK', x: 0.035, y: 0.50, num: 1 },
  { role: 'DF', x: 0.20, y: 0.24, num: 4 },
  { role: 'DF', x: 0.17, y: 0.52, num: 5 },
  { role: 'DF', x: 0.20, y: 0.78, num: 3 },
  { role: 'MF', x: 0.40, y: 0.36, num: 8 },
  { role: 'MF', x: 0.40, y: 0.66, num: 10 },
  { role: 'FW', x: 0.47, y: 0.50, num: 9 },
];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;
// Deterministic RNG so screenshot scenes and demo matches repeat exactly.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
