// The fish catalogue: 32 base species crossed with 4 tide-variants gives
// 128 named fish. Each base carries its own silhouette, palette, fight
// temperament and habitat; variants shift rarity, price and colour, so a
// Moon Koi is a genuinely different catch from a plain Koi, not a rename.

// name, body colour, belly, fin, pattern, len(cm base), kg base, price base,
// temperament (surge style), depth band 0 shallow / 1 mid / 2 deep, hours
const BASES = [
  ['Minnow', '#9fb8c4', '#e8f2f4', '#6d8a96', 'plain', 9, 0.05, 3, 'dart', 0, 'day'],
  ['Perch', '#7fa653', '#e6e3b8', '#c96f3b', 'bars', 24, 0.4, 12, 'dart', 0, 'day'],
  ['Bluegill', '#4f7fa8', '#cfe3ee', '#2e4d6b', 'spot', 18, 0.3, 10, 'dart', 0, 'day'],
  ['Trout', '#8a9a7b', '#f0e6d2', '#b5654a', 'speckle', 34, 0.8, 26, 'leap', 1, 'dawn'],
  ['Carp', '#a8894f', '#e8d9ae', '#7a5f30', 'scales', 46, 2.2, 30, 'sulk', 1, 'day'],
  ['Catfish', '#5d6b73', '#b9c4c9', '#3c474e', 'whisker', 58, 3.4, 44, 'sulk', 2, 'night'],
  ['Pike', '#5f7d4a', '#dfe6c8', '#40542e', 'speckle', 62, 2.8, 52, 'run', 1, 'dawn'],
  ['Bass', '#6b8f5e', '#eef0d8', '#47663c', 'stripe', 40, 1.6, 48, 'leap', 0, 'day'],
  ['Koi', '#e8e2d4', '#f7f3e8', '#d96f3c', 'patch', 44, 1.9, 90, 'sulk', 0, 'day'],
  ['Eel', '#4a5d52', '#9db3a4', '#2f4038', 'plain', 70, 1.4, 58, 'run', 2, 'night'],
  ['Sturgeon', '#7d8a94', '#d8dee2', '#55636c', 'ridge', 110, 14, 180, 'sulk', 2, 'day'],
  ['Salmon', '#c47a6b', '#f2ddd4', '#8f4f42', 'speckle', 66, 3.8, 96, 'leap', 1, 'dawn'],
  ['Herring', '#a8bfcc', '#eef5f8', '#74909e', 'stripe', 22, 0.2, 8, 'dart', 0, 'day'],
  ['Mackerel', '#3f7d8c', '#dfeef0', '#26525e', 'bars', 32, 0.7, 22, 'run', 1, 'day'],
  ['Cod', '#8d9a86', '#e6ead9', '#5f6d58', 'speckle', 58, 3.1, 64, 'sulk', 2, 'day'],
  ['Halibut', '#6d7a6b', '#d9e0d2', '#49564a', 'spot', 92, 9.5, 150, 'sulk', 2, 'day'],
  ['Snapper', '#c45d4e', '#f4d9cf', '#8f3a30', 'stripe', 42, 1.8, 72, 'run', 1, 'dusk'],
  ['Grouper', '#7a6a52', '#ded2ba', '#54482f', 'spot', 74, 6.2, 128, 'sulk', 2, 'dusk'],
  ['Tuna', '#3c5f7d', '#cfdee8', '#27435c', 'stripe', 98, 16, 220, 'run', 2, 'day'],
  ['Marlin', '#2e4d73', '#b9cfe2', '#1d3550', 'bill', 180, 42, 480, 'leap', 2, 'day'],
  ['Anglerfish', '#4d4258', '#8d7f9e', '#332a3e', 'lure', 48, 2.6, 160, 'sulk', 2, 'night'],
  ['Lanternfish', '#5d7d9e', '#cfe0ee', '#3c5875', 'glow', 14, 0.08, 38, 'dart', 2, 'night'],
  ['Seahorse', '#d9a44f', '#f4e3ba', '#a87a30', 'curl', 12, 0.03, 66, 'dart', 0, 'day'],
  ['Puffer', '#c9b458', '#f2e8c4', '#96823a', 'spike', 26, 0.9, 54, 'sulk', 0, 'dusk'],
  ['Ray', '#6b7d8c', '#ccd8e0', '#47596a', 'wing', 84, 5.4, 118, 'run', 2, 'dusk'],
  ['Shark Pup', '#8a99a8', '#e8eef2', '#5d6f80', 'fin', 88, 7.8, 196, 'run', 2, 'dusk'],
  ['Golden Dorado', '#d9a83c', '#f7e8b8', '#a87d24', 'stripe', 72, 5.9, 260, 'leap', 1, 'dawn'],
  ['Arowana', '#b85d6b', '#f0d4d8', '#843c47', 'scales', 64, 2.4, 240, 'leap', 0, 'dusk'],
  ['Glassfish', '#bfe0e6', '#f2fbfc', '#8ab8c2', 'glass', 11, 0.04, 46, 'dart', 0, 'night'],
  ['Oarfish', '#c47d8c', '#f2dbe0', '#96525f', 'ribbon', 150, 11, 340, 'run', 2, 'night'],
  ['Coelacanth', '#4f6478', '#a8bccc', '#33475c', 'ridge', 120, 22, 520, 'sulk', 2, 'night'],
  ['Tide Leviathan', '#2e5d5a', '#a8d4cc', '#1d403d', 'glow', 210, 68, 1200, 'run', 2, 'night'],
];

const VARIANTS = [
  { tag: '', rarity: 'common', priceMul: 1, sizeMul: 1, weight: 62, tint: null },
  { tag: 'Brine ', rarity: 'uncommon', priceMul: 1.9, sizeMul: 1.12, weight: 24, tint: '#7fd4c9' },
  { tag: 'Gilt ', rarity: 'rare', priceMul: 3.6, sizeMul: 1.25, weight: 10, tint: '#f2c14e' },
  { tag: 'Moon ', rarity: 'legendary', priceMul: 7.5, sizeMul: 1.45, weight: 4, tint: '#c9b8f2' },
];

export const RARITY_COLORS = {
  common: '#b9cdd6', uncommon: '#6fd3a7', rare: '#f2c14e', legendary: '#c9a8ff',
};

export const FISH = [];
BASES.forEach((b, bi) => {
  VARIANTS.forEach((v, vi) => {
    FISH.push({
      id: bi * 4 + vi,
      base: bi,
      name: v.tag + b[0],
      body: b[1], belly: b[2], fin: b[3], pattern: b[4],
      lenCm: Math.round(b[5] * v.sizeMul),
      kg: +(b[6] * v.sizeMul * v.sizeMul).toFixed(2),
      price: Math.round(b[7] * v.priceMul),
      temperament: b[8], depth: b[9], hours: b[10],
      rarity: v.rarity, weight: v.weight, tint: v.tint,
      // Which waters hold it: a sliding window over the 16 waters, so
      // travelling genuinely changes the pool instead of reskinning it.
      waters: [bi % 16, (bi + 5) % 16, (bi + 11) % 16],
    });
  });
});

export const FISH_COUNT = FISH.length; // 128
