// Sixteen named waters. Each has its own palette, unlock price, tide
// temper (how likely the ebb snatches an unbanked creel), depth profile
// and a one-line character note the codex shows. Later waters pay more
// and bite rarer, but the tide there is greedier.

export const WATERS = [
  { name: 'Millpond', cost: 0, snatch: 0.03, payMul: 1.0, sky: ['#f7c98b', '#f2e3c2'], water: ['#3d7d8c', '#1d4a58'], hill: '#5d7d63', note: 'Still water, forgiving tide. Learn the ledger here.' },
  { name: 'Heron Marsh', cost: 120, snatch: 0.04, payMul: 1.1, sky: ['#f2b98a', '#e8ddba'], water: ['#4a8577', '#20504a'], hill: '#52755a', note: 'Reeds hide perch; herons grade your cast.' },
  { name: 'Lantern Quay', cost: 260, snatch: 0.05, payMul: 1.2, sky: ['#e8a37c', '#e6cfae'], water: ['#38687d', '#173d4f'], hill: '#4a6b63', note: 'Harbour lamps draw night fish to the piles.' },
  { name: 'Saltmarsh Creek', cost: 420, snatch: 0.06, payMul: 1.3, sky: ['#f0b183', '#ecd9b4'], water: ['#43807d', '#1e4f4d'], hill: '#5f7d55', note: 'The creek reverses twice a day and so do the fish.' },
  { name: 'Gullrock Bay', cost: 650, snatch: 0.07, payMul: 1.45, sky: ['#eaa27e', '#e2cda6'], water: ['#356d8a', '#14384f'], hill: '#4f6d6b', note: 'Gulls mark the bait balls; cast where they scream.' },
  { name: 'Kelpshadow Cove', cost: 900, snatch: 0.08, payMul: 1.6, sky: ['#e2967d', '#dec39e'], water: ['#2e6b6b', '#123f42'], hill: '#45655c', note: 'Kelp forests hold grouper and lost lures.' },
  { name: 'Amber Shoals', cost: 1250, snatch: 0.09, payMul: 1.75, sky: ['#eda06f', '#e8c491'], water: ['#3a7d94', '#17455e'], hill: '#5d7050', note: 'Amber light, amber fish, amber prices.' },
  { name: 'Fogbell Reach', cost: 1650, snatch: 0.10, payMul: 1.9, sky: ['#d9a58c', '#dcc7a8'], water: ['#406d7d', '#1a3d4a'], hill: '#54685e', note: 'The fog bell tolls when something big moves.' },
  { name: 'Coral Ledger Reef', cost: 2200, snatch: 0.11, payMul: 2.1, sky: ['#f0a878', '#eccd9e'], water: ['#2e7d94', '#124a63'], hill: '#4a7060', note: 'Every coral head is an entry; every fish a receipt.' },
  { name: 'Stormglass Sound', cost: 2900, snatch: 0.12, payMul: 2.3, sky: ['#c98d7d', '#d3bda0'], water: ['#33586e', '#122e42'], hill: '#42584f', note: 'Weather turns fast and so does the bite.' },
  { name: 'Moonpool Hollow', cost: 3800, snatch: 0.13, payMul: 2.55, sky: ['#b88a8c', '#cbb49e'], water: ['#2e5d73', '#102f45'], hill: '#3d524c', note: 'Moon variants surface here first.' },
  { name: 'Wreck of the Vesper', cost: 4900, snatch: 0.14, payMul: 2.8, sky: ['#c98a72', '#d6b894'], water: ['#2a5468', '#0e2a3d'], hill: '#3a4f4a', note: 'A drowned chapel bell, a congregation of cod.' },
  { name: 'Abyssal Stair', cost: 6400, snatch: 0.15, payMul: 3.1, sky: ['#a87d8c', '#bfa48f'], water: ['#234a63', '#0a2438'], hill: '#33463f', note: 'Steps down into water that has never seen noon.' },
  { name: 'Ember Current', cost: 8300, snatch: 0.16, payMul: 3.45, sky: ['#d98a63', '#e0b184'], water: ['#386a7a', '#12303f'], hill: '#4a5844', note: 'Warm current, hot tempers, dorado at dawn.' },
  { name: 'The Drowned Exchange', cost: 10800, snatch: 0.17, payMul: 3.85, sky: ['#b57d7a', '#c7a88b'], water: ['#26536b', '#0c283d'], hill: '#36493f', note: 'Merchants traded here once. The fish kept the books.' },
  { name: 'Leviathan Deep', cost: 14000, snatch: 0.18, payMul: 4.3, sky: ['#8c6d85', '#a8918a'], water: ['#1d4059', '#071c2e'], hill: '#2c3d38', note: 'Something below is keeping accounts of its own.' },
];

export const WEATHERS = [
  { name: 'Fair', bite: 1.0, rare: 1.0, icon: 'sun' },
  { name: 'Breeze', bite: 1.15, rare: 1.1, icon: 'wind' },
  { name: 'Overcast', bite: 1.25, rare: 1.2, icon: 'cloud' },
  { name: 'Drizzle', bite: 1.4, rare: 1.35, icon: 'rain' },
  { name: 'Storm edge', bite: 0.8, rare: 1.8, icon: 'storm' },
  { name: 'Glass calm', bite: 0.9, rare: 1.5, icon: 'calm' },
];

// Every water has four tide forms — dawn, noon, dusk and night — so the
// catalogue is 16 waters x 4 forms = 64 water forms. A form is real, not
// a label: it scales what a landed fish sells for and shifts how greedy
// the ebb is, and the scene palette already follows the same bands.
export const TIDE_FORMS = [
  { id: 'dawn', label: 'DAWN', pay: 1.08, ebb: -0.01, note: 'first light, forgiving ebb' },
  { id: 'noon', label: 'NOON', pay: 1.0, ebb: 0, note: 'honest prices, honest tide' },
  { id: 'dusk', label: 'DUSK', pay: 1.15, ebb: 0.01, note: 'best bite, greedier ebb' },
  { id: 'night', label: 'NIGHT', pay: 1.25, ebb: 0.02, note: 'moon prices, hungriest ebb' },
];
export const WATER_FORM_COUNT = WATERS.length * TIDE_FORMS.length; // 64

export function tideFormAt(hour) {
  const band = hourBand(hour);
  return TIDE_FORMS.find((f) => f.id === (band === 'day' ? 'noon' : band));
}

export function hourBand(hour) {
  if (hour < 7.5) return 'dawn';
  if (hour < 17.5) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}
