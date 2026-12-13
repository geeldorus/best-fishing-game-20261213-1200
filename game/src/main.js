// Tideledger — the tide lends you fish; bank the catch, or fish the ebb
// and lose the creel. Entry point: canvas setup, the frame loop, screen
// routing, and the ?shot= scenes the screenshots are taken from.

import { G, play, loadGame, saveGame } from './state.js';
import { update, pressAction, releaseAction, decide, sellCreel } from './engine.js';
import { drawScene } from './render-scene.js';
import { drawTopBar, drawLeftPanel, drawRightPanel, drawBottomBar, drawMeters, drawChoiceCard } from './render-hud.js';
import { drawShop, drawCodex, drawOrders } from './render-screens.js';
import { attachInput, input } from './input-controls.js';
import { applyShotScene } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShotScene(shot);
} else {
  loadGame();
  if (!play.logTicker) play.logTicker = 'Hold SPACE to charge a cast. Bank the creel before the ebb takes it.';
}
attachInput(canvas);

function render() {
  play.buttons = [];
  ctx.fillStyle = '#0a1a22';
  ctx.fillRect(0, 0, 1280, 720);
  drawLeftPanel(ctx);
  drawRightPanel(ctx);
  if (G.screen === 'shop') drawShop(ctx);
  else if (G.screen === 'codex') drawCodex(ctx);
  else if (G.screen === 'orders') drawOrders(ctx);
  else {
    drawScene(ctx);
    drawMeters(ctx);
    if (play.phase === 'landed') drawChoiceCard(ctx);
  }
  drawTopBar(ctx);
  drawBottomBar(ctx);
}

let last = performance.now();
let saveT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot || shot === 'fight') update(dt, input);
  else play.t += dt; // shot scenes stay composed; only water and birds move
  render();
  if (!shot) {
    saveT += dt;
    if (saveT > 6) { saveT = 0; saveGame(); }
  }
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for play-testing and curious players in the console.
window.TIDELEDGER = { G, play, pressAction, releaseAction, decide, sellCreel };
