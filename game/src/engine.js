// The fishing engine: cast, bite, hook, fight, land, and the decision
// that defines the game — bank the catch now, keep it in the creel for a
// growing freshness bonus while the ebb may snatch it, release it for
// respect, or enter it in the day's contest against six named rivals.

import { FISH, RARITY_COLORS } from './data-fish.js';
import { WATERS, hourBand, tideFormAt } from './data-waters.js';
import { ORDERS, FEATS, RIVALS, RIVAL_STATES } from './data-gear-orders.js';
import {
  G, play, equippedGear, creelCapacity, kitTier, freshnessMul, freshnessFor, creelValue,
  snatchChance, snatchChanceFor, addLog, saveGame, startDay, weatherNow, codexCount,
} from './state.js';
import { clamp, pickWeighted, fmt } from './rng.js';
import { sfx } from './audio-synth.js';

export const SCENE = { x: 214, y: 62, w: 852, h: 556 };
export const WATERLINE = SCENE.y + 300;

let rng = Math.random;
export function setEngineRng(fn) { rng = fn; }

function say(text, seconds = 2.6) { play.message = text; play.messageT = seconds; }

export function spawnSplash(x, y, n = 16, colour = '#dff2f5') {
  for (let i = 0; i < n; i++) {
    play.particles.push({
      x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 170,
      life: 0.45 + rng() * 0.4, t: 0, colour, r: 1.4 + rng() * 2.4,
    });
  }
  play.ripples.push({ x, y: WATERLINE + 4, r: 6, t: 0 });
}

// Which fish can bite here, now, at this depth: water pool, hour band,
// depth band and gear all genuinely filter the 128-fish catalogue.
export function bitePool(depth) {
  const band = hourBand(G.hour);
  const { bait, lure } = equippedGear();
  return FISH.filter((f) => f.waters.includes(G.water))
    .map((f) => {
      let w = f.weight;
      if (f.depth === depth) w *= 3.2; else if (Math.abs(f.depth - depth) === 1) w *= 0.8; else w *= 0.18;
      if (f.hours === band) w *= 2.6; else if (f.hours === 'day' && band !== 'night') w *= 0.7; else w *= 0.22;
      if (f.rarity !== 'common') w *= bait.rare * lure.rare * weatherNow().rare * (1 + kitTier('charm') * 0.18);
      if (band === 'night') w *= 1 + kitTier('lantern') * 0.25;
      return { fish: f, w };
    });
}

export function rollCatch(depth) {
  const pool = bitePool(depth);
  const { fish } = pickWeighted(rng, pool, (p) => p.w);
  const sizeRoll = 0.72 + rng() * 0.65;               // small to trophy
  const kg = +(fish.kg * sizeRoll * sizeRoll).toFixed(2);
  const lenCm = Math.round(fish.lenCm * sizeRoll);
  const value = Math.max(1, Math.round(fish.price * sizeRoll * WATERS[G.water].payMul * tideFormAt(G.hour).pay));
  return { fishId: fish.id, name: fish.name, rarity: fish.rarity, kg, lenCm, value, depth, hour: G.hour };
}

export function beginCharge() {
  if (play.phase !== 'idle') return;
  play.phase = 'charging'; play.power = 0; play.powerDir = 1;
}

export function releaseCast() {
  if (play.phase !== 'charging') return;
  // The ebb rolls before the cast lands: keeping a full creel is a bet.
  if (G.creel.length > 0 && rng() < snatchChance()) {
    const lost = creelValue();
    const n = G.creel.length;
    G.creel = []; G.stats.snatched++;
    sfx.snatch();
    addLog(`The ebb snatched your creel: ${n} fish worth ${fmt(lost)}c, gone.`);
    say(`THE EBB TOOK THE CREEL — ${n} fish, ${fmt(lost)}c lost`, 3.4);
    checkFeats();
  }
  const reach = 0.18 + play.power * 0.78;
  const x = SCENE.x + 150 + reach * (SCENE.w - 220);
  const depth = reach < 0.42 ? 0 : reach < 0.72 ? 1 : 2;
  play.bobber = { x, y: WATERLINE, depth, flyT: 0, fromX: SCENE.x + 128, fromY: SCENE.y + 196 };
  play.phase = 'flying';
  sfx.cast();
}

function scheduleBite() {
  const { bait, lure } = equippedGear();
  const speed = bait.bite * lure.bite * weatherNow().bite;
  play.biteAt = play.t + (2.2 + rng() * 4.5) / speed;
  play.nibbleAt = play.t + 0.8 + rng() * 1.6;
}

export function pressAction() {
  // One button reads the moment: cast, hook, or reel. Timing is the skill.
  if (play.phase === 'idle') beginCharge();
  else if (play.phase === 'bite') hookFish();
  else if (play.phase === 'waiting') {
    say('Too soon — you scared it off the bait.', 1.8);
    play.phase = 'idle'; play.bobber = null; sfx.splash();
  }
}

export function releaseAction() {
  if (play.phase === 'charging') releaseCast();
}

function hookFish() {
  const depth = play.bobber ? play.bobber.depth : 1;
  play.hooked = rollCatch(depth);
  const fish = FISH[play.hooked.fishId];
  play.phase = 'fight';
  play.distance = 62 + fish.kg * 2.2;
  play.tension = 34; play.strain = 0; play.slack = 0;
  play.fishState = 'running'; play.stateT = 0;
  sfx.hook(); sfx.splash();
  if (play.bobber) spawnSplash(play.bobber.x, WATERLINE, 22);
  say(`HOOKED — something ${fish.temperament === 'leap' ? 'leaps' : fish.temperament === 'sulk' ? 'sulks deep' : 'runs'}!`, 1.6);
}

export function landFish() {
  const c = play.hooked;
  const fish = FISH[c.fishId];
  play.hooked = null; play.bobber = null;
  play.landedFish = c; play.phase = 'landed';
  G.stats.caught++;
  if (c.rarity === 'rare') G.stats.rare++;
  if (c.rarity === 'legendary') G.stats.legendary++;
  G.stats.biggest = Math.max(G.stats.biggest, c.kg);
  const entry = G.codex[c.fishId] || { count: 0, bestKg: 0 };
  entry.count++; entry.bestKg = Math.max(entry.bestKg, c.kg);
  G.codex[c.fishId] = entry;
  sfx.landed();
  spawnSplash(SCENE.x + 150, WATERLINE, 30, RARITY_COLORS[c.rarity]);
  addLog(`Landed a ${c.name}, ${c.kg} kg, worth ${fmt(c.value)}c (${fish.rarity}).`);
  checkFeats(); saveGame();
}

// The PLAN forecast for a landed fish, computed from live state: keeping
// it grows the creel to count + 1 at the higher freshness multiplier, but
// the next cast risks the ebb snatching the whole creel, so KEEP is an
// expected value; SELL and BANK are certain money. Shown before deciding.
export function planChoice(c) {
  const countAfter = G.creel.length + 1;
  const freshAfter = freshnessFor(countAfter);
  const snatchAfter = snatchChanceFor(countAfter);
  const keepGross = Math.round((G.creel.reduce((s, f) => s + f.value, 0) + c.value) * freshAfter);
  return {
    keepGross, freshAfter, snatchAfter,
    keepEV: Math.round(keepGross * (1 - snatchAfter)),
    sell: c.value, bank: creelValue(),
  };
}

// The four-way priced choice on every landed fish.
export function decide(choice) {
  const c = play.landedFish;
  if (!c) return;
  play.landedFish = null; play.phase = 'idle';
  if (choice === 'keep') {
    if (G.creel.length >= creelCapacity()) {
      say('Creel is full — bank it or let this one go.', 2.4);
      play.landedFish = c; play.phase = 'landed'; return;
    }
    G.creel.push(c);
    say(`Kept. Creel ${G.creel.length}/${creelCapacity()} — freshness x${freshnessMul().toFixed(2)}, ebb risk ${Math.round(snatchChance() * 100)}% per cast.`, 3);
    addLog(`Kept the ${c.name} in the creel (${G.creel.length} unbanked).`);
  } else if (choice === 'sell') {
    bankFish([c], 1);
    say(`Sold the ${c.name} for ${fmt(c.value)}c.`, 2.4);
  } else if (choice === 'release') {
    G.stats.released++;
    const respect = c.rarity === 'legendary' ? 12 : c.rarity === 'rare' ? 6 : c.rarity === 'uncommon' ? 3 : 1;
    G.respect += respect;
    sfx.release();
    say(`Released the ${c.name}. +${respect} respect — the water remembers.`, 2.6);
    addLog(`Released a ${c.name} (+${respect} respect).`);
  } else if (choice === 'contest') {
    const score = Math.round(c.kg * 10 + c.value * 0.4);
    if (score > G.contestBest) G.contestBest = score;
    say(`Entered the ${c.name}: contest score ${fmt(score)}. Best today ${fmt(G.contestBest)}.`, 3);
    addLog(`Entered a ${c.name} in the contest (score ${fmt(score)}).`);
    bankFish([c], 0.6); // the contest buys it at a discount after judging
  }
  checkFeats(); saveGame();
}

function orderMatches(order, c) {
  const fish = FISH[c.fishId];
  switch (order.kind) {
    case 'species': return fish.name.endsWith(order.fishName);
    case 'rarity': return order.need === 1 ? (c.rarity === 'rare' || c.rarity === 'legendary') : c.rarity !== 'common';
    case 'weight': return c.kg >= (order.text.includes('10') ? 10 : 4);
    case 'depth': return c.depth === (order.text.includes('deep') ? 2 : 0);
    case 'night': return hourBand(c.hour) === 'night';
    case 'variant': return fish.name.startsWith('Gilt') || fish.name.startsWith('Moon');
    default: return false;
  }
}

export function bankFish(list, mul) {
  let total = 0;
  for (const c of list) {
    let value = c.value * mul;
    // Orders pay their bonus the moment a matching fish is banked.
    for (const oid of [...G.activeOrders]) {
      const order = ORDERS[oid];
      if (orderMatches(order, c)) {
        G.orderProgress[oid] = (G.orderProgress[oid] || 0) + 1;
        value *= 1 + (order.bonusMul - 1) / order.need;
        if (G.orderProgress[oid] >= order.need) {
          G.ordersDone++;
          addLog(`Order filled for ${order.buyer}: ${order.text}.`);
          say(`ORDER FILLED — ${order.buyer} pays the bonus.`, 2.8);
          const next = (oid + 37) % ORDERS.length;
          G.activeOrders = G.activeOrders.map((id) => (id === oid ? next : id));
          delete G.orderProgress[oid];
        }
        break;
      }
    }
    total += value;
    G.stats.sold++;
  }
  total = Math.round(total);
  G.coins += total; G.stats.coins += total;
  sfx.coins();
  return total;
}

export function sellCreel() {
  if (G.creel.length === 0) { say('The creel is empty — the ledger has nothing to bank.', 2); return; }
  const mul = freshnessMul();
  const n = G.creel.length;
  const total = bankFish(G.creel, mul);
  G.creel = [];
  say(`BANKED ${n} fish at freshness x${mul.toFixed(2)} — ${fmt(total)}c. The ebb gets nothing.`, 3.2);
  addLog(`Banked ${n} fish for ${fmt(total)}c (freshness x${mul.toFixed(2)}).`);
  checkFeats(); saveGame();
}

export function buyOrEquip(item) {
  if (!G.owned.includes(item.id)) {
    if (G.coins < item.cost) { say(`Not enough coin: ${item.name} costs ${fmt(item.cost)}c.`, 2.2); return; }
    G.coins -= item.cost; G.owned.push(item.id);
    sfx.buy();
    addLog(`Bought ${item.name} for ${fmt(item.cost)}c.`);
    say(`Bought ${item.name}.`, 2);
  }
  if (item.kind === 'rod' || item.kind === 'bait' || item.kind === 'lure') {
    G.equipped[item.kind] = item.id;
    say(`Equipped ${item.name}.`, 1.6);
  }
  saveGame();
}

export function travelTo(index) {
  if (!G.unlocked[index]) {
    const cost = WATERS[index].cost;
    if (G.coins < cost) { say(`${WATERS[index].name} needs ${fmt(cost)}c to unlock.`, 2.4); return; }
    G.coins -= cost; G.unlocked[index] = true;
    addLog(`Unlocked ${WATERS[index].name} for ${fmt(cost)}c.`);
    sfx.bell();
  }
  G.water = index;
  play.phase = 'idle'; play.bobber = null; play.hooked = null; play.landedFish = null;
  say(`${WATERS[index].name} — ${WATERS[index].note}`, 3);
  saveGame();
}

export function endDay() {
  const rivalBest = Math.max(...G.rivals.map((r) => r.score));
  const won = G.contestBest > 0 && G.contestBest >= rivalBest;
  let prize = 0;
  if (won) { prize = 150 + G.day * 25; G.coins += prize; G.stats.coins += prize; G.contestWins++; }
  const creelNote = G.creel.length ? ` Creel banked at dusk for ${fmt(bankFish(G.creel, freshnessMul()))}c.` : '';
  G.creel = [];
  addLog(`Day ${G.day} closed. Contest best ${fmt(G.contestBest)} vs rivals ${fmt(rivalBest)}${won ? ` — WON ${fmt(prize)}c` : ''}.${creelNote}`);
  say(won ? `CONTEST WON — ${fmt(prize)}c. Day ${G.day + 1} dawns.` : `Day ${G.day} done. ${G.contestBest ? 'The rivals take the contest.' : 'No contest entry today.'} Day ${G.day + 1} dawns.`, 3.6);
  startDay(G.day + 1);
  play.phase = 'idle'; play.bobber = null; play.hooked = null; play.landedFish = null;
  sfx.bell(); checkFeats(); saveGame();
}

export function checkFeats() {
  const metricValue = {
    caught: G.stats.caught, sold: G.stats.sold, released: G.stats.released,
    coins: G.stats.coins, species: codexCount(), orders: G.ordersDone,
    rare: G.stats.rare, legendary: G.stats.legendary, biggest: G.stats.biggest,
    contest: G.contestWins, days: G.stats.days, snatched: G.stats.snatched,
  };
  for (const feat of FEATS) {
    if (!G.featsDone.includes(feat.id) && metricValue[feat.metric] >= feat.goal) {
      G.featsDone.push(feat.id);
      say(`FEAT — ${feat.name} (${feat.title}). ${G.featsDone.length} of 36.`, 3);
      addLog(`Feat earned: ${feat.name}.`);
      sfx.feat();
    }
  }
}

function updateFight(dt, reeling) {
  const fish = FISH[play.hooked.fishId];
  const { rod } = equippedGear();
  play.stateT += dt;
  // Readable fish states cycle by temperament; the surge is telegraphed
  // by the state label and the line colour before tension spikes.
  const cycle = { dart: 1.1, leap: 1.6, run: 2.0, sulk: 2.6 }[fish.temperament];
  if (play.stateT > cycle) {
    play.stateT = 0;
    const states = fish.temperament === 'leap' ? ['running', 'LEAPING', 'tired']
      : fish.temperament === 'sulk' ? ['sulking', 'running', 'tired']
      : fish.temperament === 'dart' ? ['darting', 'running', 'tired']
      : ['RUNNING', 'running', 'tired'];
    play.fishState = states[Math.floor(rng() * states.length)];
    if (play.fishState === 'LEAPING' && play.bobber) spawnSplash(play.bobber.x, WATERLINE, 14);
  }
  const surge = play.fishState === 'RUNNING' || play.fishState === 'LEAPING' ? 26
    : play.fishState === 'sulking' ? 10 : play.fishState === 'tired' ? -6 : 14;
  const weight = clamp(fish.kg / 6, 0.25, 2.4);
  if (reeling) {
    play.tension += (30 + surge * weight) * dt / rod.grace;
    const inGreen = play.tension > 32 && play.tension < 78;
    play.distance -= (inGreen ? 15 : 6) * rod.power * dt * (play.fishState === 'tired' ? 1.7 : 1);
    if (Math.random() < dt * 9) sfx.reel();
  } else {
    play.tension -= 34 * dt;
    play.distance += (play.fishState === 'RUNNING' ? 5.5 : 1.6) * weight * dt;
  }
  play.tension = clamp(play.tension, 0, 112);
  if (play.tension > 92) {
    play.strain += dt;
    if (Math.random() < dt * 3) sfx.strain();
    if (play.strain > 0.85 + kitTier('line') * 0.35) {
      play.hooked = null; play.bobber = null; play.phase = 'idle'; G.stats.snapped++;
      sfx.snap();
      say('THE LINE SNAPPED — ease off when it runs.', 3);
      addLog('Line snapped under strain.');
      return;
    }
  } else play.strain = Math.max(0, play.strain - dt * 1.6);
  if (play.tension < 7) {
    play.slack += dt;
    if (play.slack > 1.5) {
      play.hooked = null; play.bobber = null; play.phase = 'idle';
      say('Slack line — it shook the hook free.', 2.6);
      addLog('Fish shook free on a slack line.');
      return;
    }
  } else play.slack = 0;
  if (play.distance <= 0) landFish();
}

function updateRivals(dt) {
  G.rivals.forEach((r, i) => {
    r.t -= dt;
    if (r.t <= 0) {
      r.t = 1.6 + rng() * 2.6;
      r.state = (r.state + 1) % RIVAL_STATES.length;
      if (RIVAL_STATES[r.state] === 'landing') {
        const gain = Math.round((18 + rng() * 90) * RIVALS[i].skill * (0.7 + G.hour / 30));
        r.score += gain; r.best = Math.max(r.best, gain);
      }
    }
  });
}

function updateShadows(dt) {
  if (play.shadows.length < 9 && rng() < dt * 0.7) {
    play.shadows.push({
      x: SCENE.x + 170 + rng() * (SCENE.w - 240),
      y: WATERLINE + 34 + rng() * 190,
      dir: rng() < 0.5 ? -1 : 1, speed: 14 + rng() * 30,
      size: 0.5 + rng() * 1.5, wob: rng() * 6.28,
    });
  }
  for (const s of play.shadows) {
    s.x += s.dir * s.speed * dt;
    s.wob += dt * 3;
    if (play.bobber && play.phase === 'waiting') {
      const dx = play.bobber.x - s.x;
      if (Math.abs(dx) < 190) s.x += Math.sign(dx) * dt * 22; // drawn to the bait
    }
    if (s.x < SCENE.x + 130) s.dir = 1;
    if (s.x > SCENE.x + SCENE.w - 30) s.dir = -1;
  }
}

export function update(dt, input) {
  play.t += dt;
  if (play.messageT > 0) play.messageT -= dt;
  // The day clock: a full day is about seven minutes of fishing.
  if (G.screen === 'fish') {
    G.hour += dt * (16 / 420);
    if (G.hour >= 22) { endDay(); return; }
  }
  updateRivals(dt);
  updateShadows(dt);
  for (const p of play.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  play.particles = play.particles.filter((p) => p.t < p.life);
  for (const r of play.ripples) { r.t += dt; r.r += dt * 46; }
  play.ripples = play.ripples.filter((r) => r.t < 1.6);

  if (play.phase === 'charging') {
    play.power += play.powerDir * dt * 0.85;
    if (play.power > 1) { play.power = 1; play.powerDir = -1; }
    if (play.power < 0) { play.power = 0; play.powerDir = 1; }
  } else if (play.phase === 'flying' && play.bobber) {
    play.bobber.flyT += dt * 1.7;
    if (play.bobber.flyT >= 1) {
      play.phase = 'waiting';
      sfx.splash();
      spawnSplash(play.bobber.x, WATERLINE, 12);
      scheduleBite();
    }
  } else if (play.phase === 'waiting') {
    if (play.t >= play.nibbleAt && play.t < play.biteAt) {
      play.nibbleAt = play.t + 0.9 + rng() * 1.4;
      sfx.nibble();
      if (play.bobber) play.ripples.push({ x: play.bobber.x, y: WATERLINE + 4, r: 4, t: 0 });
    }
    if (play.t >= play.biteAt) {
      play.phase = 'bite';
      play.biteWindow = 0.85;
      sfx.bite();
      if (play.bobber) spawnSplash(play.bobber.x, WATERLINE, 10);
    }
  } else if (play.phase === 'bite') {
    play.biteWindow -= dt;
    if (play.biteWindow <= 0) {
      play.phase = 'idle'; play.bobber = null;
      say('It took the bait and left. Watch for the dip, then strike.', 2.6);
    }
  } else if (play.phase === 'fight' && play.hooked) {
    updateFight(dt, input.reeling);
  }
}
