// Code-drawn scene art: sky, hills, lighthouse, dock, angler, water,
// fish silhouettes and the line. Fish are drawn from their catalogue
// palette and pattern so a Gilt Koi reads differently from a plain Perch.

import { FISH, RARITY_COLORS } from './data-fish.js';
import { WATERS, hourBand, tideFormAt } from './data-waters.js';
import { RIVALS } from './data-gear-orders.js';
import { G, play, freshnessMul, creelValue, snatchChance } from './state.js';
import { fmt } from './rng.js';
import { SCENE, WATERLINE } from './engine.js';
import { clamp, lerp } from './rng.js';

export function panel(ctx, x, y, w, h, title) {
  ctx.save();
  const pg = ctx.createLinearGradient(x, y, x, y + h);
  pg.addColorStop(0, 'rgba(43,101,112,0.96)');
  pg.addColorStop(1, 'rgba(28,72,84,0.96)');
  ctx.fillStyle = pg;
  ctx.strokeStyle = 'rgba(242,193,78,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 10, y + 8);
    ctx.strokeStyle = 'rgba(242,193,78,0.3)';
    ctx.beginPath(); ctx.moveTo(x + 10, y + 28); ctx.lineTo(x + w - 10, y + 28); ctx.stroke();
  }
  ctx.restore();
}

export function text(ctx, str, x, y, size = 13, colour = '#e8f0ee', align = 'left', bold = false, font = 'Georgia, serif') {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function bar(ctx, x, y, w, h, frac, colour, bg = 'rgba(255,255,255,0.14)') {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = colour;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) { ctx.beginPath(); ctx.roundRect(x, y, fw, h, h / 2); ctx.fill(); }
  ctx.restore();
}

// One fish, drawn facing right, centred at (x, y), length px long.
export function drawFish(ctx, fish, x, y, len, flip = 1, alpha = 1) {
  const h = len * (fish.pattern === 'ribbon' || fish.pattern === 'curl' ? 0.2 : 0.38);
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  // tail
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.62, -h * 0.72);
  ctx.lineTo(-len * 0.56, 0);
  ctx.lineTo(-len * 0.62, h * 0.72);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, fish.body); grad.addColorStop(0.62, fish.body); grad.addColorStop(1, fish.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.12, len * 0.28, h * 0.34);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.6, -len * 0.44, 0);
  ctx.fill();
  if (fish.tint) {
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = fish.tint;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.12, len * 0.42, h * 0.34, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = alpha;
  }
  // dorsal fin
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.06, -h * 0.78, len * 0.26, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.34, -len * 0.12, -h * 0.42);
  ctx.fill();
  // patterns
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, len * 0.46, h * 0.5, 0, 0, 6.29); ctx.clip();
  if (fish.pattern === 'bars' || fish.pattern === 'stripe') {
    ctx.fillStyle = fish.fin; ctx.globalAlpha = alpha * 0.55;
    const n = fish.pattern === 'bars' ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const bx = fish.pattern === 'bars' ? -len * 0.3 + i * len * 0.15 : -len * 0.05;
      ctx.fillRect(bx, fish.pattern === 'bars' ? -h / 2 : -h * 0.1, len * 0.055, fish.pattern === 'bars' ? h : h * 0.2);
    }
  } else if (fish.pattern === 'speckle' || fish.pattern === 'spot' || fish.pattern === 'patch') {
    ctx.fillStyle = fish.fin; ctx.globalAlpha = alpha * 0.6;
    for (let i = 0; i < 14; i++) {
      const px = -len * 0.38 + ((i * 37) % 80) / 100 * len * 0.85;
      const py = -h * 0.32 + ((i * 53) % 60) / 100 * h * 0.64;
      ctx.beginPath(); ctx.arc(px, py, len * (fish.pattern === 'patch' ? 0.07 : 0.025), 0, 6.29); ctx.fill();
    }
  } else if (fish.pattern === 'scales' || fish.pattern === 'ridge') {
    ctx.strokeStyle = fish.fin; ctx.globalAlpha = alpha * 0.5; ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.13, 0, h * 0.42, -1.1, 1.1); ctx.stroke();
    }
  } else if (fish.pattern === 'glow' || fish.pattern === 'lure') {
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-len * 0.32 + i * len * 0.13, h * 0.16, 2.6, 0, 6.29); ctx.fill();
    }
    if (fish.pattern === 'lure') {
      ctx.strokeStyle = fish.fin; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(len * 0.3, -h * 0.3);
      ctx.quadraticCurveTo(len * 0.52, -h * 0.95, len * 0.66, -h * 0.55); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(len * 0.66, -h * 0.52, 4.5, 0, 6.29); ctx.fill();
    }
  } else if (fish.pattern === 'whisker') {
    ctx.strokeStyle = fish.belly; ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.48, s * h * 0.12);
      ctx.quadraticCurveTo(len * 0.72, s * h * 0.3, len * 0.8, s * h * 0.08); ctx.stroke();
    }
  } else if (fish.pattern === 'bill') {
    ctx.fillStyle = fish.fin;
    ctx.beginPath(); ctx.moveTo(len * 0.5, -2); ctx.lineTo(len * 0.95, 0); ctx.lineTo(len * 0.5, 3); ctx.closePath(); ctx.fill();
  } else if (fish.pattern === 'spike') {
    ctx.strokeStyle = fish.fin; ctx.lineWidth = 1.6;
    for (let i = 0; i < 10; i++) {
      const a = -2.4 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len * 0.34, Math.sin(a) * h * 0.42);
      ctx.lineTo(Math.cos(a) * len * 0.44, Math.sin(a) * h * 0.62);
      ctx.stroke();
    }
  }
  ctx.restore();
  // detail layer over every pattern: overlapping scale arcs, a lateral
  // line, a pectoral fin, tail rays and a wet highlight, so the trophy
  // fish reads as a fish and not a flat silhouette
  if (len > 54) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.46, h * 0.5, 0, 0, 6.29); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.3;
    const sr = len * 0.055;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 9; col++) {
        const sx = -len * 0.36 + col * sr * 1.55 + (row % 2) * sr * 0.75;
        const sy = -h * 0.3 + row * h * 0.2;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(16,34,43,0.3)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, h * 0.02);
    ctx.quadraticCurveTo(0, -h * 0.08, len * 0.44, h * 0.04);
    ctx.stroke();
    const shine = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.1);
    shine.addColorStop(0, 'rgba(255,255,255,0.4)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.beginPath(); ctx.ellipse(-len * 0.02, -h * 0.26, len * 0.36, h * 0.2, -0.08, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.fillStyle = fish.fin; ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath();
    ctx.moveTo(len * 0.16, h * 0.14);
    ctx.quadraticCurveTo(len * 0.02, h * 0.52, -len * 0.12, h * 0.5);
    ctx.quadraticCurveTo(len * 0.04, h * 0.3, len * 0.16, h * 0.14);
    ctx.fill(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(16,34,43,0.35)'; ctx.lineWidth = 1.4;
    for (const fy of [-0.5, -0.25, 0, 0.25, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      ctx.lineTo(-len * 0.6, h * fy * 1.25);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(16,34,43,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(len * 0.47, h * 0.1, len * 0.045, 0.4, 2.4); ctx.stroke();
  }
  // eye + gill
  ctx.fillStyle = '#10222b';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.14, Math.max(2, len * 0.028), 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(len * 0.35, -h * 0.17, Math.max(0.8, len * 0.01), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,43,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(len * 0.2, 0, h * 0.36, -1.2, 1.2); ctx.stroke();
  ctx.restore();
}

function skyColours() {
  const band = hourBand(G.hour);
  const w = WATERS[G.water];
  if (band === 'night') return ['#16283f', '#33506b'];
  if (band === 'dawn') return ['#f2a56b', '#f7dcb0'];
  if (band === 'dusk') return ['#e07a5f', '#f2c48d'];
  return w.sky;
}

export function drawScene(ctx) {
  const { x, y, w, h } = SCENE;
  const water = WATERS[G.water];
  const band = hourBand(G.hour);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  // sky
  const [skyTop, skyBot] = skyColours();
  let grad = ctx.createLinearGradient(0, y, 0, WATERLINE);
  grad.addColorStop(0, skyTop); grad.addColorStop(1, skyBot);
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, WATERLINE - y);
  // sun / moon travelling the day arc
  const dayFrac = clamp((G.hour - 6) / 16, 0, 1);
  const sunX = x + 90 + dayFrac * (w - 220);
  const sunY = WATERLINE - 36 - Math.sin(dayFrac * Math.PI) * 190;
  if (band === 'night') {
    ctx.fillStyle = '#f2ead2';
    ctx.beginPath(); ctx.arc(x + w - 150, y + 74, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = skyTop;
    ctx.beginPath(); ctx.arc(x + w - 136, y + 66, 22, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const sx = x + ((i * 137) % w), sy = y + ((i * 89) % 220);
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,236,180,0.95)'); glow.addColorStop(0.25, 'rgba(255,214,140,0.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, 6.29); ctx.fill();
  }
  // clouds
  ctx.fillStyle = band === 'night' ? 'rgba(30,48,70,0.8)' : 'rgba(255,248,232,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = x + ((i * 211 + play.t * (4 + i)) % (w + 160)) - 80;
    const cy = y + 42 + (i % 3) * 44;
    for (const [ox, oy, r] of [[0, 0, 30], [30, 6, 22], [-30, 8, 20], [8, -12, 20]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, 6.29); ctx.fill();
    }
  }
  // hills, two layers
  for (const [base, amp, colour, seed] of [[WATERLINE - 66, 54, water.hill, 3], [WATERLINE - 26, 34, shade(water.hill, -28), 7]]) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.moveTo(x, WATERLINE);
    for (let px = 0; px <= w; px += 24) {
      ctx.lineTo(x + px, base - Math.abs(Math.sin(px * 0.008 + seed)) * amp - Math.sin(px * 0.03 + seed) * 8);
    }
    ctx.lineTo(x + w, WATERLINE); ctx.closePath(); ctx.fill();
  }
  // lighthouse on the far point
  const lx = x + w - 84, ly = WATERLINE - 118;
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath(); ctx.moveTo(lx - 13, WATERLINE); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, WATERLINE); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b84a3c';
  ctx.fillRect(lx - 10.5, ly + 26, 21, 15); ctx.fillRect(lx - 12, ly + 66, 24, 15);
  ctx.fillStyle = '#2c3e4a'; ctx.fillRect(lx - 9, ly - 14, 18, 15);
  ctx.fillStyle = band === 'night' || band === 'dusk' ? '#ffe9a8' : '#cfe0e8';
  ctx.fillRect(lx - 5, ly - 11, 10, 9);
  if (band === 'night' || band === 'dusk') {
    const beam = ctx.createLinearGradient(lx, ly, lx - 330, ly + 60);
    beam.addColorStop(0, 'rgba(255,233,168,0.4)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(lx - 4, ly - 8); ctx.lineTo(lx - 340, ly + 26); ctx.lineTo(lx - 340, ly + 96); ctx.closePath(); ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,48,60,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const bx = x + ((i * 173 + play.t * 14) % (w + 80)) - 40;
    const by = y + 66 + (i % 3) * 30 + Math.sin(play.t * 2 + i) * 4;
    const flap = Math.sin(play.t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
    ctx.stroke();
  }
  // water body
  grad = ctx.createLinearGradient(0, WATERLINE, 0, y + h);
  grad.addColorStop(0, water.water[0]); grad.addColorStop(1, water.water[1]);
  ctx.fillStyle = grad; ctx.fillRect(x, WATERLINE, w, y + h - WATERLINE);
  // light rays + sun glitter path
  ctx.save();
  ctx.globalAlpha = band === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#fff3cf';
  for (let i = 0; i < 6; i++) {
    const rx = x + 140 + i * 120 + Math.sin(play.t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(rx, WATERLINE); ctx.lineTo(rx + 34, WATERLINE);
    ctx.lineTo(rx + 92, y + h); ctx.lineTo(rx + 30, y + h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (band !== 'night') {
    ctx.fillStyle = 'rgba(255,240,200,0.34)';
    for (let i = 0; i < 22; i++) {
      const gy = WATERLINE + 8 + i * 10 + Math.sin(i * 7.3) * 3;
      const spread = 20 + i * 4.6;
      const gx = sunX + Math.sin(play.t * 2.4 + i * 2.7) * spread + Math.sin(i * 13.1) * 26;
      ctx.fillRect(gx - 9 - i * 0.5, gy, 18 + i, 2);
    }
  }
  // depth band labels
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  const bands = [['SHALLOW', 0.3], ['MID-WATER', 0.57], ['DEEP', 0.86]];
  for (const [label, frac] of bands) {
    const bx = x + 150 + frac * (w - 220);
    ctx.fillStyle = 'rgba(232,240,238,0.4)';
    ctx.fillText(label, bx, WATERLINE + 16);
    ctx.strokeStyle = 'rgba(232,240,238,0.16)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(bx, WATERLINE + 24); ctx.lineTo(bx, y + h - 12); ctx.stroke();
    ctx.setLineDash([]);
  }
  // weed + rocks on the bottom
  ctx.strokeStyle = 'rgba(46,110,84,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const wx = x + 150 + ((i * 67) % (w - 190));
    const sway = Math.sin(play.t * 1.3 + i) * 7;
    ctx.beginPath(); ctx.moveTo(wx, y + h);
    ctx.quadraticCurveTo(wx + sway, y + h - 34, wx + sway * 1.7, y + h - 58 - (i % 4) * 12);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,44,54,0.8)';
  for (let i = 0; i < 9; i++) {
    const rx = x + 170 + ((i * 113) % (w - 230));
    ctx.beginPath(); ctx.ellipse(rx, y + h - 4, 26 + (i % 3) * 14, 13, 0, Math.PI, 6.29); ctx.fill();
  }
  // fish shadows cruising
  for (const s of play.shadows) {
    const bob = Math.sin(s.wob) * 5;
    drawFish(ctx, FISH[(Math.floor(s.size * 40) % 32) * 4], s.x, s.y + bob, 44 * s.size, s.dir, 0.34);
  }
  // surface wave line
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 8) {
    const wy = WATERLINE + Math.sin(px * 0.045 + play.t * 2.2) * 2.4;
    px === 0 ? ctx.moveTo(x + px, wy) : ctx.lineTo(x + px, wy);
  }
  ctx.stroke();
  // ripples
  for (const r of play.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.t / 1.6)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
  }
  drawDockAndAngler(ctx);
  drawLineAndBobber(ctx);
  drawWorldTags(ctx);
  // splash particles
  for (const p of play.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.strokeStyle = 'rgba(242,193,78,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

export const ANGLER = { x: SCENE.x + 92, dockY: WATERLINE - 6 };

function rodTip(ctx) {
  const bend = play.phase === 'fight' ? clamp(play.tension / 100, 0, 1) * 46
    : play.phase === 'charging' ? -play.power * 30 : 6 + Math.sin(play.t * 1.4) * 3;
  return { x: ANGLER.x + 118 - bend * 0.55, y: ANGLER.dockY - 128 + bend };
}

function drawDockAndAngler(ctx) {
  const { x } = SCENE;
  const dockY = ANGLER.dockY;
  // posts + planks
  ctx.fillStyle = '#4a3626';
  for (const px of [x + 18, x + 74, x + 130]) ctx.fillRect(px, dockY, 11, 96);
  ctx.fillStyle = '#6d4f33';
  ctx.fillRect(x, dockY - 10, 168, 12);
  ctx.strokeStyle = 'rgba(30,20,12,0.5)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + 4, dockY - 8 + i * 2.2); ctx.lineTo(x + 164, dockY - 8 + i * 2.2); ctx.stroke(); }
  // creel basket on the dock, fish tails showing how full it is
  const cx = x + 34, cy = dockY - 40;
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath(); ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy); ctx.lineTo(cx + 18, cy + 30); ctx.lineTo(cx - 18, cy + 30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,42,22,0.65)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - 23 + i * 2, cy + 6 + i * 7); ctx.lineTo(cx + 23 - i * 2, cy + 6 + i * 7); ctx.stroke(); }
  G.creel.slice(0, 5).forEach((c, i) => {
    drawFish(ctx, FISH[c.fishId], cx - 12 + i * 7, cy - 4 - (i % 2) * 5, 30, i % 2 ? -1 : 1, 0.95);
  });
  text(ctx, `CREEL ${G.creel.length}`, cx - 26, cy - 30, 11, '#f2c14e', 'left', true);
  // angler: coat, hat, legs, arm to the rod
  const ax = ANGLER.x, ay = dockY - 10;
  const lean = play.phase === 'fight' ? -7 : play.phase === 'charging' ? play.power * 6 : Math.sin(play.t * 1.1) * 1.6;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean * Math.PI / 180);
  ctx.strokeStyle = '#31424e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-9, 0); ctx.moveTo(0, -52); ctx.lineTo(11, 0); ctx.stroke();
  ctx.fillStyle = '#2e4d5c';
  ctx.beginPath(); ctx.moveTo(-13, -96); ctx.lineTo(13, -96); ctx.lineTo(10, -48); ctx.lineTo(-10, -48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-13, -96, 26, 6);
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(2, -108, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a4a2e';
  ctx.beginPath(); ctx.ellipse(2, -116, 17, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(-8, -130, 20, 15);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-8, -119, 20, 4);
  ctx.strokeStyle = '#2e4d5c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(6, -88); ctx.lineTo(34, -72); ctx.stroke();
  ctx.restore();
  // rod, bending with tension
  const tip = rodTip(ctx);
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 26, ay - 76);
  ctx.quadraticCurveTo(ax + 86, ay - 122, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.8)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ax + 34, ay - 68, 7, 0, 6.29); ctx.stroke();
}

function drawLineAndBobber(ctx) {
  const tip = rodTip(ctx);
  const { x, w } = SCENE;
  if (play.phase === 'idle' || play.phase === 'charging') {
    // aim marker: where the cast will land at current power/aim
    const reach = play.phase === 'charging' ? 0.18 + play.power * 0.78 : 0.18 + play.aimX * 0.78;
    const tx = x + 150 + reach * (w - 220);
    ctx.strokeStyle = 'rgba(242,193,78,0.85)'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, WATERLINE - 150 - reach * 60, tx, WATERLINE);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.ellipse(tx, WATERLINE + 3, 17, 5, 0, 0, 6.29); ctx.stroke();
    const depth = reach < 0.42 ? 'SHALLOW' : reach < 0.72 ? 'MID' : 'DEEP';
    text(ctx, depth, tx, WATERLINE - 26, 12, '#f2c14e', 'center', true);
    return;
  }
  if (!play.bobber) return;
  const b = play.bobber;
  let bx = b.x, by = WATERLINE + Math.sin(play.t * 2.6) * 2.5;
  if (play.phase === 'flying') {
    const t = clamp(b.flyT, 0, 1);
    bx = lerp(b.fromX, b.x, t);
    by = lerp(b.fromY, WATERLINE, t) - Math.sin(t * Math.PI) * 130;
  }
  if (play.phase === 'bite') by = WATERLINE + 13;
  if (play.phase === 'fight') {
    // the hooked fish thrashes at a distance that shrinks as you reel
    const fx = x + 190 + clamp(play.distance / 130, 0.06, 1) * (w - 300);
    const fy = WATERLINE + 46 + Math.sin(play.t * 5) * 13;
    bx = fx; by = fy;
    const fish = FISH[play.hooked.fishId];
    const len = clamp(46 + play.hooked.kg * 7, 52, 168);
    ctx.save();
    ctx.translate(fx, fy); ctx.rotate(Math.sin(play.t * 6.5) * 0.24);
    drawFish(ctx, fish, 0, 0, len, -1, 0.96);
    ctx.restore();
    if (play.fishState === 'LEAPING') {
      drawFish(ctx, fish, fx, WATERLINE - 44 - Math.abs(Math.sin(play.t * 4)) * 26, len * 0.9, -1, 0.95);
    }
    // tension-coloured line, taut and straight when it matters
    const danger = play.tension > 80, slack = play.tension < 16;
    ctx.strokeStyle = danger ? '#ff6b57' : slack ? 'rgba(200,220,228,0.5)' : '#ffe9a8';
    ctx.lineWidth = danger ? 2.6 : 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    if (slack) ctx.quadraticCurveTo((tip.x + fx) / 2, Math.max(tip.y, fy) + 60, fx, fy);
    else ctx.lineTo(fx, fy);
    ctx.stroke();
    text(ctx, play.fishState, fx, fy - len * 0.34 - 22, 15,
      play.fishState === 'RUNNING' || play.fishState === 'LEAPING' ? '#ff9a86' : '#ffe9a8', 'center', true);
    return;
  }
  ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 24, bx, by);
  ctx.stroke();
  // bobber
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(bx, by, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c44536';
  ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, 6.29); ctx.fill();
  ctx.fillRect(bx - 1.4, by - 15, 2.8, 9);
  if (play.phase === 'bite') {
    const frac = clamp(play.biteWindow / 0.85, 0, 1);
    ctx.strokeStyle = '#ff6b57'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(bx, by - 6, 26, -Math.PI / 2, -Math.PI / 2 + frac * 6.29); ctx.stroke();
    text(ctx, 'STRIKE!', bx, by - 62, 24, '#ff6b57', 'center', true);
  }
}

// State labels pinned to the world itself — water and tide form over the
// hills, creel freshness by the dock, contest leader by the lighthouse —
// so the picture carries its numbers, not just the sidebars.
function pillTag(ctx, x, y, str, colour = '#ffe9a8') {
  ctx.save();
  ctx.font = 'bold 12.5px Georgia, serif';
  const w = ctx.measureText(str).width + 18;
  ctx.fillStyle = 'rgba(16,48,58,0.82)';
  ctx.strokeStyle = 'rgba(242,193,78,0.75)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.roundRect(x, y, w, 23, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = colour; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x + 9, y + 12);
  ctx.restore();
  return w;
}

function drawWorldTags(ctx) {
  const { x, y, w } = SCENE;
  const water = WATERS[G.water];
  const form = tideFormAt(G.hour);
  const risk = Math.round(snatchChance() * 100);
  pillTag(ctx, x + 12, y + 10,
    `${water.name.toUpperCase()} · ${form.label} FORM · pay x${form.pay.toFixed(2)} · ebb-snatch ${risk}%/cast`);
  const leader = G.rivals.reduce((best, r, i) => (r.score > best.score ? { score: r.score, name: RIVALS[i].name } : best),
    { score: G.contestBest, name: 'YOU' });
  const leaderText = `LEADER ${leader.name} ${fmt(leader.score)}`;
  ctx.font = 'bold 12.5px Georgia, serif';
  pillTag(ctx, x + w - ctx.measureText(leaderText).width - 30, y + 10, leaderText, '#ffd9a8');
  if (G.creel.length > 0) {
    pillTag(ctx, x + 62, WATERLINE - 92,
      `CREEL fresh x${freshnessMul().toFixed(2)} · worth ${fmt(creelValue())}c`, '#b8f0cd');
  }
}

export { RARITY_COLORS };
