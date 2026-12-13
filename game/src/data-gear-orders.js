// Gear, orders, feats and rivals, all generated combinatorially:
// 10 rods + 14 baits + 12 lures + 16 kit upgrades = 52 gear items;
// 12 buyers x 12 order templates = 144 orders; 12 metrics x 3 tiers =
// 36 feats. Numbers here are the totals strip the cover screenshot lists.

const rodNames = ['Willow Switch', 'Hazel Cane', 'Split Bamboo', 'Glassfibre Pike', 'Carbon Ledger', 'Tideglass Rod', 'Stormwood Longrod', 'Moonpool Wand', 'Leviathan Tamer', 'The Auditor'];
export const RODS = rodNames.map((name, i) => ({
  id: 'rod' + i, kind: 'rod', name, cost: Math.round(60 * Math.pow(1.85, i)),
  power: 1 + i * 0.16,          // reel speed
  grace: 1 + i * 0.13,          // tension forgiveness
  note: ['casts true', 'forgiving tip', 'long reach', 'deep water', 'reads the run', 'moon-tuned', 'storm-proof', 'silent cast', 'holds leviathans', 'settles every account'][i],
}));

const baitNames = ['Bread Crumb', 'Garden Worm', 'Maggot Tin', 'Sweetcorn', 'Shrimp Tail', 'Crab Chunk', 'Squid Strip', 'Glow Grub', 'Amber Paste', 'Moon Moth', 'Silver Fry', 'Ember Beetle', 'Leviathan Roe', 'Ledger Leech'];
export const BAITS = baitNames.map((name, i) => ({
  id: 'bait' + i, kind: 'bait', name, cost: Math.round(35 * Math.pow(1.7, i)),
  bite: 1 + i * 0.09, rare: 1 + i * 0.11,
  note: i < 4 ? 'honest bait' : i < 9 ? 'draws better fish' : 'the rare ones notice',
}));

const lureNames = ['Tin Spoon', 'Red Devil', 'Frog Popper', 'Deep Diver', 'Jighead Minnow', 'Spinnerbait', 'Glow Squid', 'Amber Shad', 'Moon Spinner', 'Storm Plug', 'Leviathan Swimbait', 'The Final Entry'];
export const LURES = lureNames.map((name, i) => ({
  id: 'lure' + i, kind: 'lure', name, cost: Math.round(45 * Math.pow(1.78, i)),
  depthBias: (i % 3), rare: 1 + i * 0.1, bite: 1 + i * 0.05,
  note: ['shallow flash', 'shallow flash', 'surface splash', 'runs deep', 'mid-water dart', 'mid-water thump', 'night glow', 'dusk shimmer', 'moon flash', 'storm rattle', 'deep and huge', 'no fish audits this'][i],
}));

const kitNames = [
  ['Wicker Creel', 'creel', 4], ['Deep Creel', 'creel', 6], ['Iced Creel', 'creel', 9], ['Ledger Creel', 'creel', 13],
  ['Oilskin Boots', 'boots', 1], ['Tide Boots', 'boots', 2], ['Anchor Boots', 'boots', 3],
  ['Pocket Lantern', 'lantern', 1], ['Harbour Lantern', 'lantern', 2], ['Moon Lantern', 'lantern', 3],
  ['Lucky Knot Charm', 'charm', 1], ['Gilt Hook Charm', 'charm', 2], ['Tideledger Seal', 'charm', 3],
  ['Waxed Line', 'line', 1], ['Braided Line', 'line', 2], ['Unbreakable Ledger Line', 'line', 3],
];
export const KIT = kitNames.map(([name, slot, tier], i) => ({
  id: 'kit' + i, kind: 'kit', name, slot, tier,
  cost: Math.round(90 * Math.pow(1.9, i)),
  note: slot === 'creel' ? `holds ${tier} fish` : slot === 'boots' ? 'the ebb snatches less' :
    slot === 'lantern' ? 'night fish bite sooner' : slot === 'charm' ? 'rarer fish, oftener' : 'the line forgives more',
}));

export const GEAR = [...RODS, ...BAITS, ...LURES, ...KIT]; // 52

const BUYERS = ['Widow Hart', 'Chef Bram', 'The Night Ferry', 'Old Fenwick', 'Sister Marigold', 'Captain Ilo', 'The Glasshouse', 'Tomas the Smoker', 'Auntie Rue', 'The Drowned Exchange', 'Professor Vane', 'Moth & Daughter'];
const ORDER_TEMPLATES = [
  { kind: 'species', text: (f) => `3 x ${f} for the table`, need: 3, bonus: 2.2 },
  { kind: 'rarity', text: () => '1 rare or better, any water', need: 1, bonus: 3.0 },
  { kind: 'weight', text: () => 'one fish over 4 kg', need: 1, bonus: 2.6 },
  { kind: 'species', text: (f) => `2 x ${f}, fresh today`, need: 2, bonus: 2.0 },
  { kind: 'depth', text: () => '2 deep-water fish', need: 2, bonus: 2.4 },
  { kind: 'night', text: () => '2 night fish', need: 2, bonus: 2.8 },
  { kind: 'species', text: (f) => `5 x ${f} for the smoker`, need: 5, bonus: 2.4 },
  { kind: 'variant', text: () => '1 Gilt or Moon variant', need: 1, bonus: 3.4 },
  { kind: 'weight', text: () => 'one fish over 10 kg', need: 1, bonus: 3.2 },
  { kind: 'species', text: (f) => `1 x ${f}, the bigger the better`, need: 1, bonus: 2.6 },
  { kind: 'depth', text: () => '3 shallow-water fish', need: 3, bonus: 1.8 },
  { kind: 'rarity', text: () => '3 uncommon or better', need: 3, bonus: 2.2 },
];
const ORDER_FISH = ['Perch', 'Trout', 'Carp', 'Bass', 'Salmon', 'Cod', 'Snapper', 'Mackerel', 'Koi', 'Pike', 'Herring', 'Catfish'];

export const ORDERS = [];
BUYERS.forEach((buyer, bi) => {
  ORDER_TEMPLATES.forEach((t, ti) => {
    ORDERS.push({
      id: bi * 12 + ti, buyer, kind: t.kind, need: t.need, bonusMul: t.bonus,
      fishName: ORDER_FISH[(bi + ti) % ORDER_FISH.length],
      text: t.text(ORDER_FISH[(bi + ti) % ORDER_FISH.length]),
    });
  });
}); // 144

const FEAT_METRICS = [
  ['caught', 'fish landed', [10, 100, 500]], ['sold', 'fish banked', [10, 100, 400]],
  ['released', 'fish released', [5, 50, 200]], ['coins', 'coins earned', [1000, 20000, 150000]],
  ['species', 'species in the codex', [16, 64, 128]], ['orders', 'orders filled', [3, 25, 100]],
  ['rare', 'rare fish landed', [1, 15, 60]], ['legendary', 'legendary fish landed', [1, 5, 20]],
  ['biggest', 'heaviest fish (kg)', [5, 20, 60]], ['contest', 'contest wins', [1, 5, 15]],
  ['days', 'days fished', [3, 14, 40]], ['snatched', 'creels lost to the ebb', [1, 5, 15]],
];
const FEAT_TITLES = ['First Entry', 'Kept Books', 'Master of the Ledger'];
export const FEATS = [];
FEAT_METRICS.forEach(([metric, label, tiers], mi) => {
  tiers.forEach((goal, ti) => FEATS.push({
    id: mi * 3 + ti, metric, goal, tier: ti,
    name: `${label} ${goal}`, title: FEAT_TITLES[ti],
  }));
}); // 36

// Named rivals with five readable states; their contest score grows
// through the day so the tournament is a race you can watch.
export const RIVALS = [
  { name: 'Old Fenwick', style: 'patient sulk-reader', skill: 0.82, colour: '#c9a86a' },
  { name: 'Captain Ilo', style: 'storm chaser', skill: 0.94, colour: '#6fb3d3' },
  { name: 'Sister Marigold', style: 'dawn specialist', skill: 0.88, colour: '#d38ab0' },
  { name: 'Tomas the Smoker', style: 'order filler', skill: 0.78, colour: '#9db37a' },
  { name: 'Moth', style: 'night ledger keeper', skill: 1.0, colour: '#b8a8e8' },
  { name: 'The Auditor', style: 'never loses a creel', skill: 1.08, colour: '#e8e2d4' },
];
export const RIVAL_STATES = ['casting', 'waiting', 'HOOKED', 'landing', 'boasting'];
