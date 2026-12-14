// HUD on all four sides, per the winner-study cover formula: top rule
// slogan, left waters with progress, right rivals and orders, bottom
// totals strip listing the catalogue counts, and a priced pending
// choice whenever a fish is landed.

import { FISH, RARITY_COLORS } from './data-fish.js';
import { WATERS, tideFormAt, WATER_FORM_COUNT } from './data-waters.js';
import { planChoice } from './engine.js';
import { ORDERS, RIVALS, RIVAL_STATES } from './data-gear-orders.js';
import {
  G, play, creelCapacity, freshnessMul, creelValue, snatchChance,
  codexCount, weatherNow, equippedGear,
} from './state.js';
import { panel, text, bar, drawFish } from './render-scene.js';
import { fmt, clamp } from './rng.js';

export function button(ctx, x, y, w, h, label, action, opts = {}) {
  const { fill = 'rgba(38,84,102,0.92)', colour = '#e8f0ee', size = 13, disabled = false } = opts;
  ctx.save();
  ctx.fillStyle = disabled ? 'rgba(52,66,72,0.8)' : fill;
  ctx.strokeStyle = opts.hot ? '#ff9a86' : 'rgba(242,193,78,0.65)';
  ctx.lineWidth = opts.hot ? 2.4 : 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - size / 2 - 1, size, disabled ? '#bdd6dc' : colour, 'center', true);
  ctx.restore();
  if (!disabled) play.buttons.push({ x, y, w, h, action });
}

function clockText() {
  const hh = Math.floor(G.hour);
  const mm = Math.floor((G.hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawTopBar(ctx) {
  ctx.fillStyle = 'rgba(20,56,68,0.97)';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(1280, 56); ctx.stroke();
  text(ctx, 'TIDELEDGER', 14, 7, 25, '#f2c14e', 'left', true);
  text(ctx, 'The tide lends you fish. Bank the catch — or fish the ebb and lose the creel.', 14, 36, 13.5, '#cfe0e4');
  const items = [
    [`DAY ${G.day}`, clockText()],
    [weatherNow().name.toUpperCase(), WATERS[G.water].name],
    [`${fmt(G.coins)}c`, `respect ${G.respect}`],
    [`CODEX ${codexCount()} of 128`, `ORDERS ${G.ordersDone} of 144`],
    [`FEATS ${G.featsDone.length} of 36`, `FORMS ${G.unlocked.filter(Boolean).length * 4} of ${WATER_FORM_COUNT}`],
  ];
  items.forEach(([a, b], i) => {
    const x = 640 + i * 128;
    text(ctx, a, x, 8, 15, '#ffe9a8', 'left', true);
    text(ctx, b, x, 31, 12.5, '#c4dde2');
  });
}

export function drawLeftPanel(ctx) {
  panel(ctx, 8, 62, 198, 556, 'WATERS  ·  64 FORMS');
  WATERS.forEach((w, i) => {
    const y = 96 + i * 27.5;
    const here = i === G.water;
    const open = G.unlocked[i];
    if (here) {
      ctx.fillStyle = 'rgba(242,193,78,0.2)';
      ctx.beginPath(); ctx.roundRect(14, y - 3, 186, 25, 5); ctx.fill();
    }
    text(ctx, `${i + 1}. ${w.name}`, 18, y, 12.5, here ? '#ffe9a8' : open ? '#dcebe8' : '#a9c6cc', 'left', here);
    text(ctx, open ? `x${w.payMul.toFixed(2)}` : `${fmt(w.cost)}c`, 196, y, 11.5, open ? '#6fd3a7' : '#f2c14e', 'right');
    play.buttons.push({ x: 14, y: y - 3, w: 186, h: 25, action: () => ({ type: 'travel', index: i }) });
  });
  const w = WATERS[G.water];
  const form = tideFormAt(G.hour);
  text(ctx, `${form.label} form: pay x${form.pay.toFixed(2)}, ebb ${form.ebb >= 0 ? '+' : ''}${Math.round(form.ebb * 100)}%`, 18, 96 + 16 * 27.5 + 2, 11.5, '#ffd9a8', 'left', true);
  text(ctx, `ebb risk here ${Math.round(w.snatch * 100)}% + creel`, 18, 96 + 16 * 27.5 + 19, 11.5, '#ffb09e');
  wrapText(ctx, w.note, 18, 96 + 16 * 27.5 + 38, 176, 11.5, '#c4dde2');
}

export function drawRightPanel(ctx) {
  panel(ctx, 1074, 62, 198, 330, 'CONTEST  ·  RIVALS');
  const rows = RIVALS.map((r, i) => ({ name: r.name, colour: r.colour, score: G.rivals[i].score, state: RIVAL_STATES[G.rivals[i].state] }))
    .concat([{ name: 'YOU', colour: '#f2c14e', score: G.contestBest, state: G.contestBest ? 'entered' : 'no entry' }])
    .sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => {
    const y = 98 + i * 40;
    text(ctx, `${i + 1}`, 1084, y, 14, '#bdd6dc', 'left', true);
    text(ctx, r.name, 1104, y, 13.5, r.name === 'YOU' ? '#ffe9a8' : '#dcebe8', 'left', r.name === 'YOU');
    text(ctx, fmt(r.score), 1262, y, 14, r.colour, 'right', true);
    text(ctx, r.state, 1104, y + 18, 11.5, r.state === 'HOOKED' ? '#ff9a86' : '#bdd6dc');
    bar(ctx, 1152, y + 21, 110, 5, clamp(r.score / 700, 0, 1), r.colour);
  });
  panel(ctx, 1074, 400, 198, 218, 'ORDERS  ·  144');
  G.activeOrders.forEach((oid, i) => {
    const order = ORDERS[oid];
    const y = 434 + i * 60;
    text(ctx, order.buyer, 1084, y, 12.5, '#ffe9a8', 'left', true);
    wrapText(ctx, order.text, 1084, y + 17, 178, 12, '#cfe0e4');
    const done = G.orderProgress[oid] || 0;
    text(ctx, `${done} of ${order.need}  ·  bonus x${order.bonusMul}`, 1084, y + 42, 11.5, '#6fd3a7');
  });
}

export function wrapText(ctx, str, x, y, maxW, size, colour) {
  ctx.save();
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, ly, size, colour);
      line = ''; ly += size + 3;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, ly, size, colour);
  ctx.restore();
  return ly;
}

export function drawBottomBar(ctx) {
  ctx.fillStyle = 'rgba(20,56,68,0.97)';
  ctx.fillRect(0, 624, 1280, 96);
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 624); ctx.lineTo(1280, 624); ctx.stroke();
  // totals strip: the catalogue in one line, winner-style
  text(ctx, '128 FISH  ·  64 WATER FORMS (16x4 TIDES)  ·  144 ORDERS  ·  52 GEAR  ·  36 FEATS  ·  6 RIVALS  ·  120 LOG',
    640, 630, 14.5, '#f2c14e', 'center', true);
  const { rod, bait, lure } = equippedGear();
  text(ctx, `${rod.name}  ·  ${bait.name}  ·  ${lure.name}`, 14, 632, 12.5, '#c4dde2');
  // creel ledger: the carry-or-bank numbers, always visible
  const risk = Math.round(snatchChance() * 100);
  text(ctx, `CREEL ${G.creel.length} of ${creelCapacity()}  ·  worth ${fmt(creelValue())}c at freshness x${freshnessMul().toFixed(2)}  ·  ebb risk ${risk}% per cast`,
    14, 654, 14, G.creel.length ? '#ffe9a8' : '#bdd6dc', 'left', G.creel.length > 0);
  if (G.creel.length > 0) {
    const p = snatchChance();
    text(ctx, `PLAN: BANK ${fmt(creelValue())}c certain  ·  OR FISH ON: creel EV ${fmt(Math.round(creelValue() * (1 - p)))}c (ebb-snatch ${Math.round(p * 100)}%/cast)`,
      14, 680, 12.5, '#b8f0cd', 'left', true);
  } else if (play.logTicker) text(ctx, play.logTicker.slice(0, 92), 14, 680, 12, '#c4dde2');
  // action buttons
  const by = 656, bh = 52;
  button(ctx, 596, by, 150, bh, play.phase === 'bite' ? 'STRIKE!' : play.phase === 'fight' ? 'HOLD: REEL' : 'HOLD: CAST',
    () => ({ type: 'press' }), { fill: play.phase === 'bite' ? '#8c3527' : '#26546a', size: 16, hot: play.phase === 'bite' });
  button(ctx, 754, by, 150, bh, `BANK CREEL ${fmt(creelValue())}c`, () => ({ type: 'sellCreel' }),
    { fill: '#3d6b4a', size: 14, disabled: G.creel.length === 0 });
  button(ctx, 912, by, 82, bh, 'SHOP', () => ({ type: 'screen', screen: 'shop' }), { size: 14 });
  button(ctx, 1002, by, 82, bh, 'CODEX', () => ({ type: 'screen', screen: 'codex' }), { size: 14 });
  button(ctx, 1092, by, 82, bh, 'ORDERS', () => ({ type: 'screen', screen: 'orders' }), { size: 14 });
  button(ctx, 1182, by, 84, bh, 'END DAY', () => ({ type: 'endDay' }), { size: 13 });
}

export function drawMeters(ctx) {
  if (play.phase === 'charging') {
    const x = 440, y = 96, w = 400;
    panel(ctx, x - 14, y - 12, w + 28, 66);
    text(ctx, 'CAST POWER — release in the gold for deep water', x, y, 13, '#ffe9a8', 'left', true);
    bar(ctx, x, y + 24, w, 16, 1, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = 'rgba(242,193,78,0.45)';
    ctx.fillRect(x + w * 0.72, y + 24, w * 0.28, 16);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x + play.power * w - 3, y + 20, 6, 24);
  }
  if (play.phase === 'fight' && play.hooked) {
    const x = 414, y = 84, w = 452;
    panel(ctx, x - 14, y - 10, w + 28, 104);
    const fish = FISH[play.hooked.fishId];
    text(ctx, `ON THE LINE — ${fish.temperament} temperament, state: ${play.fishState}`, x, y, 13.5, '#ffe9a8', 'left', true);
    text(ctx, 'TENSION — hold SPACE in the green, ease off on the run', x, y + 22, 12, '#cfe0e4');
    bar(ctx, x, y + 42, w, 15, 1, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = 'rgba(111,211,167,0.5)';
    ctx.fillRect(x + w * 0.29, y + 42, w * 0.42, 15);
    ctx.fillStyle = 'rgba(255,107,87,0.55)';
    ctx.fillRect(x + w * 0.82, y + 42, w * 0.18, 15);
    ctx.fillStyle = play.tension > 82 ? '#ff6b57' : '#ffe9a8';
    ctx.fillRect(x + clamp(play.tension / 112, 0, 1) * w - 3, y + 38, 6, 23);
    text(ctx, 'DISTANCE', x, y + 64, 11.5, '#bdd6dc', 'left', true);
    bar(ctx, x + 76, y + 65, w - 76, 10, 1 - clamp(play.distance / 130, 0, 1), '#6fb3d3');
    if (play.strain > 0.15) text(ctx, 'LINE STRAINING!', x + w, y + 64, 13, '#ff6b57', 'right', true);
    if (play.slack > 0.15) text(ctx, 'SLACK — REEL!', x + w, y + 64, 13, '#ff9a86', 'right', true);
  }
  if (play.messageT > 0 && play.message) {
    ctx.font = 'bold 17px Georgia, serif';
    const w = Math.min(820, ctx.measureText(play.message).width + 44);
    panel(ctx, 640 - w / 2, 566, w, 42);
    text(ctx, play.message, 640, 577, 17, '#ffe9a8', 'center', true);
  }
  if (play.phase === 'idle' && G.screen === 'fish') {
    text(ctx, 'Hold SPACE or the CAST button, release to cast. Strike on the dip. Hold to reel, ease on the run.',
      640, 588, 13.5, 'rgba(232,240,238,0.85)', 'center');
  }
}

// The priced pending choice: every landed fish, four ways to settle it.
export function drawChoiceCard(ctx) {
  const c = play.landedFish;
  if (!c) return;
  const fish = FISH[c.fishId];
  const x = 496, y = 104, w = 552, h = 444;
  ctx.fillStyle = 'rgba(4,16,22,0.34)';
  ctx.fillRect(214, 62, 852, 556);
  panel(ctx, x, y, w, h, `LANDED — ${c.name.toUpperCase()}`);
  text(ctx, c.rarity.toUpperCase(), x + w - 16, y + 8, 14, RARITY_COLORS[c.rarity], 'right', true);
  // watery backdrop + the fish at trophy size
  const grad = ctx.createLinearGradient(0, y + 44, 0, y + 196);
  grad.addColorStop(0, WATERS[G.water].water[0]); grad.addColorStop(1, WATERS[G.water].water[1]);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 44, w - 32, 150, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 16, y + 74); ctx.lineTo(x + w - 16, y + 74); ctx.stroke();
  drawFish(ctx, fish, x + w / 2, y + 126, clamp(150 + c.kg * 9, 170, 380), 1, 1);
  text(ctx, `${c.kg} kg  ·  ${c.lenCm} cm  ·  ${fish.temperament}  ·  codex ${codexCount()} of 128`,
    x + w / 2, y + 204, 15, '#dcebe8', 'center', true);
  const contestScore = Math.round(c.kg * 10 + c.value * 0.4);
  const rivalBest = Math.max(...G.rivals.map((r) => r.score));
  // PLAN forecast band: exact engine numbers for each way to settle
  const plan = planChoice(c);
  ctx.fillStyle = 'rgba(255,233,168,0.14)';
  ctx.strokeStyle = 'rgba(242,193,78,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x + 16, y + 228, w - 32, 50, 8); ctx.fill(); ctx.stroke();
  text(ctx, `PLAN: KEEP EV ${fmt(plan.keepEV)}c  (freshness x${plan.freshAfter.toFixed(2)}, ebb-snatch ${Math.round(plan.snatchAfter * 100)}%/cast)`,
    x + w / 2, y + 235, 14.5, '#ffe9a8', 'center', true);
  text(ctx, `OR SELL ${fmt(plan.sell)}c certain  ·  OR BANK CREEL ${fmt(plan.bank)}c certain`,
    x + w / 2, y + 256, 14.5, '#b8f0cd', 'center', true);
  const bw = (w - 48) / 2, bh = 56, bx = x + 16, by = y + 290;
  button(ctx, bx, by, bw, bh, `SELL NOW  ${fmt(c.value)}c`, () => ({ type: 'decide', choice: 'sell' }), { fill: '#3d6b4a', size: 16 });
  button(ctx, bx + bw + 16, by, bw, bh,
    `KEEP IN CREEL  (${G.creel.length + 1}/${creelCapacity()})`,
    () => ({ type: 'decide', choice: 'keep' }), { fill: '#7a5a24', size: 15, disabled: G.creel.length >= creelCapacity() });
  button(ctx, bx, by + bh + 12, bw, bh, `ENTER CONTEST  score ${fmt(contestScore)}`,
    () => ({ type: 'decide', choice: 'contest' }), { fill: '#5d4a7d', size: 15 });
  button(ctx, bx + bw + 16, by + bh + 12, bw, bh, 'RELEASE  +respect',
    () => ({ type: 'decide', choice: 'release' }), { fill: '#26546a', size: 15 });
  text(ctx, `Keep gross ${fmt(plan.keepGross)}c if the ebb spares it · contest leader ${fmt(Math.max(rivalBest, G.contestBest))} · this fish scores ${fmt(contestScore)}.`,
    x + w / 2, y + h - 24, 12, '#ffb09e', 'center');
}
