// One mutable game state, saved to localStorage. Everything the HUD
// fractions read (codex, orders, feats, waters) lives here so the cover
// screenshot and the real game show the same numbers.

import { FISH } from './data-fish.js';
import { WATERS, WEATHERS, tideFormAt } from './data-waters.js';
import { GEAR, ORDERS, RIVALS } from './data-gear-orders.js';
import { makeRng } from './rng.js';

export const SAVE_KEY = 'tideledger-save-v1';

export function freshState() {
  return {
    screen: 'fish',           // fish | shop | codex | orders
    day: 1, hour: 6.2, weather: 0,
    coins: 140, respect: 0,
    water: 0, unlocked: [true, ...Array(15).fill(false)],
    owned: ['rod0', 'bait0', 'lure0', 'kit0'],
    equipped: { rod: 'rod0', bait: 'bait0', lure: 'lure0' },
    creel: [],                // unbanked fish: the tide can take these
    codex: {},                // fishId -> {count, bestKg}
    log: [],                  // newest first, capped
    activeOrders: [0, 13, 26],
    orderProgress: {},        // orderId -> filled count
    ordersDone: 0,
    rivals: RIVALS.map((r, i) => ({ score: 0, state: i % 5, t: i * 1.7, best: 0 })),
    contestBest: 0, contestWins: 0,
    stats: { caught: 0, sold: 0, released: 0, coins: 0, rare: 0, legendary: 0, biggest: 0, snatched: 0, snapped: 0, days: 1 },
    featsDone: [],
    muted: false,
  };
}

export const G = freshState();

// Transient play state, never saved.
export const play = {
  phase: 'idle',   // idle|charging|flying|waiting|bite|fight|landed|message
  aimX: 0.55, power: 0, powerDir: 1,
  bobber: null,    // {x, y, depth}
  biteAt: 0, nibbleAt: 0, biteWindow: 0, hooked: null,
  tension: 0, distance: 0, fishState: 'running', stateT: 0, strain: 0, slack: 0,
  landedFish: null, message: '', messageT: 0, t: 0,
  particles: [], ripples: [], shadows: [],
  buttons: [], shopTab: 'rod', codexPage: 0, logTicker: '',
};

export function gearById(id) { return GEAR.find((g) => g.id === id); }
export function equippedGear() {
  return {
    rod: gearById(G.equipped.rod), bait: gearById(G.equipped.bait), lure: gearById(G.equipped.lure),
  };
}
export function creelCapacity() {
  let cap = 4;
  for (const id of G.owned) {
    const g = gearById(id);
    if (g && g.kind === 'kit' && g.slot === 'creel') cap = Math.max(cap, g.tier);
  }
  return cap;
}
export function kitTier(slot) {
  let tier = 0;
  for (const id of G.owned) {
    const g = gearById(id);
    if (g && g.kind === 'kit' && g.slot === slot) tier = Math.max(tier, g.tier);
  }
  return tier;
}
// The heart of the game: an unbanked creel earns a freshness bonus that
// grows with every fish kept, while each new cast risks the ebb taking
// the whole creel. Both numbers are shown before you cast.
export function freshnessMul() { return 1 + Math.max(0, G.creel.length - 1) * 0.12; }
export function creelValue() {
  return Math.round(G.creel.reduce((s, f) => s + f.value, 0) * freshnessMul());
}
// Ebb-snatch probability for a creel of `count` fish in the current
// water and tide form; snatchChance() is the live creel's number, and
// the PLAN forecast asks for count + 1 before you commit to keeping.
export function snatchChanceFor(count) {
  if (count === 0) return 0;
  const base = WATERS[G.water].snatch + count * 0.025 + tideFormAt(G.hour).ebb;
  return Math.max(0.01, base - kitTier('boots') * 0.02);
}
export function snatchChance() { return snatchChanceFor(G.creel.length); }
export function freshnessFor(count) { return 1 + Math.max(0, count - 1) * 0.12; }

export function addLog(text) {
  G.log.unshift({ day: G.day, hour: G.hour, text });
  if (G.log.length > 120) G.log.length = 120;
  play.logTicker = text;
}

export function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch { /* private mode */ }
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data.coins !== 'number') return false;
    Object.assign(G, freshState(), data);
    return true;
  } catch { return false; }
}

export function codexCount() { return Object.keys(G.codex).length; }
export function activeOrderList() { return G.activeOrders.map((id) => ORDERS[id]); }
export function weatherNow() { return WEATHERS[G.weather]; }

// Daily weather + rival reset, seeded by day so a day is reproducible.
export function startDay(day) {
  const rng = makeRng(day * 7919 + 13);
  G.day = day; G.hour = 6.2;
  G.weather = Math.floor(rng() * WEATHERS.length);
  G.rivals = RIVALS.map((r, i) => ({ score: 0, state: i % 5, t: rng() * 4, best: 0 }));
  G.contestBest = 0;
  G.stats.days = Math.max(G.stats.days, day);
}

export { FISH, WATERS };
