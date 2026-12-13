// Screenshot scenes (?shot=cover|shop|codex|orders). Each builds a
// believable late-game save — day 13, most waters open, a creel worth
// arguing over — so the cover shows the game mid-decision, not a title
// screen. These are real renders of the game's own code and state.

import { FISH } from './data-fish.js';
import { G, play, addLog } from './state.js';
import { SCENE, WATERLINE } from './engine.js';
import { makeRng } from './rng.js';

function lateGameSave() {
  const rng = makeRng(20261213);
  G.day = 13; G.hour = 18.4; G.weather = 3; // drizzle at dusk: best bite
  G.coins = 6840; G.respect = 47;
  G.water = 6; // Amber Shoals
  G.unlocked = G.unlocked.map((_, i) => i <= 8);
  G.owned = ['rod0', 'rod1', 'rod2', 'rod3', 'rod4', 'rod5',
    'bait0', 'bait1', 'bait2', 'bait3', 'bait4', 'bait5', 'bait6',
    'lure0', 'lure1', 'lure2', 'lure3', 'lure4', 'lure5',
    'kit0', 'kit1', 'kit2', 'kit4', 'kit5', 'kit7', 'kit8', 'kit10', 'kit13', 'kit14'];
  G.equipped = { rod: 'rod5', bait: 'bait6', lure: 'lure5' };
  // 71 of 128 species recorded, with believable counts and best weights
  G.codex = {};
  let recorded = 0;
  for (const fish of FISH) {
    if (recorded >= 71) break;
    if (rng() < 0.62) {
      G.codex[fish.id] = { count: 1 + Math.floor(rng() * 14), bestKg: +(fish.kg * (0.9 + rng() * 0.7)).toFixed(2) };
      recorded++;
    }
  }
  G.ordersDone = 38;
  G.activeOrders = [41, 77, 112];
  G.orderProgress = { 41: 2, 77: 1 };
  G.featsDone = Array.from({ length: 19 }, (_, i) => i * 1).filter((i) => i % 2 === 0).concat([1, 4, 7, 10, 13, 16, 19, 22, 25]);
  G.stats = { caught: 412, sold: 356, released: 41, coins: 58240, rare: 37, legendary: 6, biggest: 23.4, snatched: 4, snapped: 9, days: 13 };
  G.contestBest = 412; G.contestWins = 5;
  const rivalScores = [388, 451, 364, 297, 502, 468];
  G.rivals = rivalScores.map((score, i) => ({ score, state: [2, 1, 4, 0, 2, 3][i], t: 2 + i, best: 96 }));
  G.log = [];
  addLog('Banked 6 fish for 1,842c (freshness x1.60). The ebb got nothing.');
  addLog('Order filled for Chef Bram: 3 x Snapper for the table.');
  addLog('Landed a Gilt Salmon, 6.1 kg, worth 612c (rare).');
  addLog('Released a Moon Koi (+12 respect).');
  addLog('Entered a Golden Dorado in the contest (score 412).');
  addLog('The ebb snatched your creel: 4 fish worth 903c, gone.');
}

function creelFish(fishId, kg, value) {
  const fish = FISH[fishId];
  return { fishId, name: fish.name, rarity: fish.rarity, kg, lenCm: Math.round(fish.lenCm * 1.15), value, depth: fish.depth, hour: 18.1 };
}

export function applyShotScene(name) {
  lateGameSave();
  play.phase = 'idle'; play.bobber = null; play.hooked = null; play.landedFish = null;
  play.message = ''; play.messageT = 0;
  if (name === 'cover') {
    // Mid-decision: a trophy just landed, creel already carrying five
    // fish, contest leader close. The priced choice is the picture.
    G.screen = 'fish';
    G.creel = [
      creelFish(45, 3.9, 214),   // Brine Salmon
      creelFish(66, 2.6, 188),   // Gilt Snapper
      creelFish(33, 1.8, 132),   // Brine Bass
      creelFish(58, 4.4, 246),   // Gilt Cod
      creelFish(89, 1.1, 158),   // Brine Puffer
    ];
    const trophy = creelFish(107, 8.7, 936); // Moon Golden Dorado
    G.codex[trophy.fishId] = { count: 1, bestKg: 8.7 };
    play.landedFish = trophy;
    play.phase = 'landed';
    play.logTicker = 'Landed a Moon Golden Dorado, 8.7 kg — sell, keep, contest, or release?';
  } else if (name === 'fight') {
    G.screen = 'fish';
    G.creel = [creelFish(45, 3.9, 214), creelFish(66, 2.6, 188), creelFish(58, 4.4, 246)];
    play.hooked = creelFish(79, 19.4, 1240); // Moon Tuna
    play.phase = 'fight';
    play.distance = 58; play.tension = 71; play.fishState = 'RUNNING';
    play.bobber = { x: SCENE.x + 560, y: WATERLINE, depth: 2, flyT: 1 };
    play.logTicker = 'Hooked deep at Amber Shoals — it runs, ease off the reel.';
  } else if (name === 'shop') {
    G.screen = 'shop'; play.shopTab = 'rod';
    G.creel = [creelFish(45, 3.9, 214), creelFish(66, 2.6, 188)];
  } else if (name === 'codex') {
    G.screen = 'codex'; play.codexPage = 1;
  } else if (name === 'orders') {
    G.screen = 'orders';
  }
  window.__shotReady = true;
}
