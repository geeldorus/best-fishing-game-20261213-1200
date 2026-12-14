// The three ledger screens behind the fishing: the tackle shop (52 gear
// items), the codex (128 fish, silhouettes until caught) and the orders
// board with the day log (144 orders, 120-entry log).

import { FISH, RARITY_COLORS } from './data-fish.js';
import { WATERS } from './data-waters.js';
import { RODS, BAITS, LURES, KIT, ORDERS, FEATS } from './data-gear-orders.js';
import { G, play, codexCount } from './state.js';
import { panel, text, bar, drawFish } from './render-scene.js';
import { button, wrapText } from './render-hud.js';
import { fmt } from './rng.js';

const AREA = { x: 214, y: 62, w: 852, h: 556 };

function screenShell(ctx, title) {
  const grad = ctx.createLinearGradient(0, AREA.y, 0, AREA.y + AREA.h);
  grad.addColorStop(0, '#173d4f'); grad.addColorStop(1, '#0d2836');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 10); ctx.stroke();
  text(ctx, title, AREA.x + 20, AREA.y + 14, 24, '#f2c14e', 'left', true);
  button(ctx, AREA.x + AREA.w - 168, AREA.y + 12, 148, 40, 'BACK TO WATER', () => ({ type: 'screen', screen: 'fish' }), { size: 14 });
}

const SHOP_TABS = [
  ['rod', 'RODS · 10', RODS], ['bait', 'BAITS · 14', BAITS],
  ['lure', 'LURES · 12', LURES], ['kit', 'KIT · 16', KIT],
];

export function drawShop(ctx) {
  screenShell(ctx, `TACKLE SHOP — 52 gear, ${fmt(G.coins)}c in hand`);
  SHOP_TABS.forEach(([key, label], i) => {
    button(ctx, AREA.x + 20 + i * 158, AREA.y + 58, 146, 38, label,
      () => ({ type: 'shopTab', tab: key }),
      { fill: play.shopTab === key ? '#7a5a24' : '#26546a', size: 14 });
  });
  const items = SHOP_TABS.find(([k]) => k === play.shopTab)[2];
  const cols = 2;
  const cw = (AREA.w - 56) / cols;
  items.forEach((item, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = AREA.x + 20 + col * (cw + 16);
    const y = AREA.y + 108 + row * 62;
    if (y > AREA.y + AREA.h - 58) return;
    const owned = G.owned.includes(item.id);
    const equipped = G.equipped[item.kind] === item.id;
    ctx.fillStyle = equipped ? 'rgba(242,193,78,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = equipped ? '#f2c14e' : 'rgba(168,196,204,0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(x, y, cw, 54, 7); ctx.fill(); ctx.stroke();
    text(ctx, item.name, x + 12, y + 7, 15, equipped ? '#ffe9a8' : '#e8f0ee', 'left', true);
    const stat = item.kind === 'rod' ? `power x${item.power.toFixed(2)} · grace x${item.grace.toFixed(2)}`
      : item.kind === 'bait' ? `bite x${item.bite.toFixed(2)} · rare x${item.rare.toFixed(2)}`
      : item.kind === 'lure' ? `rare x${item.rare.toFixed(2)} · bite x${item.bite.toFixed(2)}`
      : item.note;
    text(ctx, `${stat} — ${item.note}`, x + 12, y + 29, 12, '#c4dde2');
    const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${fmt(item.cost)}c`;
    button(ctx, x + cw - 104, y + 9, 92, 36, label, () => ({ type: 'buy', item }),
      { fill: equipped ? '#3d6b4a' : owned ? '#26546a' : '#7a5a24', size: 13, disabled: equipped || (!owned && G.coins < item.cost) });
  });
  text(ctx, 'Gear changes the cast, the bite and the fight — not just the numbers. Creel, boots, lantern, charm and line stack.',
    AREA.x + AREA.w / 2, AREA.y + AREA.h - 30, 13, '#c4dde2', 'center');
}

export function drawCodex(ctx) {
  screenShell(ctx, `CODEX — ${codexCount()} of 128 fish recorded`);
  const perPage = 32;
  const pages = Math.ceil(FISH.length / perPage);
  play.codexPage = Math.max(0, Math.min(pages - 1, play.codexPage));
  const start = play.codexPage * perPage;
  FISH.slice(start, start + perPage).forEach((fish, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = AREA.x + 20 + col * 206;
    const y = AREA.y + 60 + row * 54;
    const entry = G.codex[fish.id];
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
    ctx.strokeStyle = entry ? RARITY_COLORS[fish.rarity] : 'rgba(125,151,160,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(x, y, 196, 48, 7); ctx.fill(); ctx.stroke();
    if (entry) {
      drawFish(ctx, fish, x + 44, y + 25, 66, 1, 1);
      text(ctx, fish.name, x + 86, y + 6, 13, '#e8f0ee', 'left', true);
      text(ctx, `x${entry.count} · best ${entry.bestKg} kg`, x + 86, y + 25, 11.5, '#c4dde2');
    } else {
      drawFish(ctx, { ...fish, body: '#1c3442', belly: '#1c3442', fin: '#162a36', tint: null }, x + 44, y + 25, 66, 1, 0.9);
      text(ctx, '???', x + 86, y + 6, 13, '#a9c6cc', 'left', true);
      text(ctx, `${fish.rarity} · ${['shallow', 'mid', 'deep'][fish.depth]}`, x + 86, y + 25, 11.5, '#a9c6cc');
    }
  });
  button(ctx, AREA.x + 20, AREA.y + AREA.h - 52, 110, 38, '< PREV', () => ({ type: 'codexPage', delta: -1 }), { size: 13, disabled: play.codexPage === 0 });
  text(ctx, `page ${play.codexPage + 1} of ${pages} — 32 species x 4 tide-variants (plain, Brine, Gilt, Moon)`,
    AREA.x + AREA.w / 2, AREA.y + AREA.h - 42, 13, '#c4dde2', 'center');
  button(ctx, AREA.x + AREA.w - 130, AREA.y + AREA.h - 52, 110, 38, 'NEXT >', () => ({ type: 'codexPage', delta: 1 }), { size: 13, disabled: play.codexPage >= pages - 1 });
}

export function drawOrders(ctx) {
  screenShell(ctx, `ORDERS & LOG — ${G.ordersDone} of 144 filled`);
  // active orders, large
  G.activeOrders.forEach((oid, i) => {
    const order = ORDERS[oid];
    const x = AREA.x + 20 + i * 276, y = AREA.y + 66, w = 262, h = 132;
    panel(ctx, x, y, w, h, order.buyer.toUpperCase());
    wrapText(ctx, order.text, x + 14, y + 40, w - 28, 15, '#e8f0ee');
    const done = G.orderProgress[oid] || 0;
    bar(ctx, x + 14, y + 84, w - 28, 12, done / order.need, '#6fd3a7');
    text(ctx, `${done} of ${order.need} banked · pays x${order.bonusMul} on matching fish`, x + 14, y + 104, 12, '#c4dde2');
  });
  // feats strip
  panel(ctx, AREA.x + 20, AREA.y + 214, AREA.w - 40, 92, `FEATS — ${G.featsDone.length} of 36`);
  FEATS.slice(0, 18).forEach((feat, i) => {
    const x = AREA.x + 36 + (i % 6) * 134;
    const y = AREA.y + 252 + Math.floor(i / 6) * 20;
    const done = G.featsDone.includes(feat.id);
    text(ctx, `${done ? '★' : '☆'} ${feat.name}`, x, y, 11, done ? '#f2c14e' : '#a9c6cc');
  });
  // day log
  panel(ctx, AREA.x + 20, AREA.y + 320, AREA.w - 40, 216, 'THE LEDGER — what the day was worth');
  const lines = G.log.slice(0, 9);
  if (lines.length === 0) text(ctx, 'No entries yet. Cast, land, and decide: bank it or fish the ebb.', AREA.x + 36, AREA.y + 356, 14, '#c4dde2');
  lines.forEach((entry, i) => {
    const hh = String(Math.floor(entry.hour)).padStart(2, '0');
    const mm = String(Math.floor((entry.hour % 1) * 60)).padStart(2, '0');
    text(ctx, `Day ${entry.day} ${hh}:${mm}`, AREA.x + 36, AREA.y + 354 + i * 20, 12.5, '#f2c14e', 'left', true);
    text(ctx, entry.text.slice(0, 96), AREA.x + 128, AREA.y + 354 + i * 20, 12.5, '#dcebe8');
  });
}
