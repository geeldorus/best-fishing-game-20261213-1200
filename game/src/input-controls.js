// Keyboard and mouse: hold to charge and reel, release to cast, click
// the panels and buttons. One action button reads the moment, so the
// skill is timing — the strike window and the tension green zone.

import { G, play } from './state.js';
import { pressAction, releaseAction, decide, sellCreel, buyOrEquip, travelTo, endDay } from './engine.js';
import { sfx, startPad } from './audio-synth.js';

export const input = { reeling: false, held: false };

export function handleAction(action) {
  if (!action) return;
  switch (action.type) {
    case 'press':
      if (play.phase === 'idle') pressAction();
      else if (play.phase === 'bite' || play.phase === 'waiting') pressAction();
      input.reeling = true;
      break;
    case 'sellCreel': sellCreel(); break;
    case 'screen': G.screen = action.screen; break;
    case 'decide': decide(action.choice); break;
    case 'buy': buyOrEquip(action.item); break;
    case 'travel': travelTo(action.index); break;
    case 'endDay': endDay(); break;
    case 'shopTab': play.shopTab = action.tab; break;
    case 'codexPage': play.codexPage += action.delta; break;
  }
}

export function attachInput(canvas) {
  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (1280 / rect.width),
      y: (ev.clientY - rect.top) * (720 / rect.height),
    };
  };

  canvas.addEventListener('pointerdown', (ev) => {
    startPad();
    const { x, y } = toGame(ev);
    // buttons from the last rendered frame, topmost last-drawn first
    for (let i = play.buttons.length - 1; i >= 0; i--) {
      const b = play.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        handleAction(b.action());
        if (b.action().type === 'press') input.held = true;
        return;
      }
    }
    if (G.screen === 'fish' && play.phase !== 'landed') {
      input.held = true; input.reeling = true;
      pressAction();
    }
  });
  window.addEventListener('pointerup', () => {
    if (input.held) releaseAction();
    input.held = false; input.reeling = false;
  });
  canvas.addEventListener('pointermove', (ev) => {
    const { x } = toGame(ev);
    if (play.phase === 'idle') {
      play.aimX = Math.max(0, Math.min(1, (x - 364) / 632));
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    startPad();
    const key = ev.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      ev.preventDefault();
      if (play.phase === 'landed') return;
      input.held = true; input.reeling = true;
      pressAction();
    } else if (key === '1') handleAction({ type: 'decide', choice: 'sell' });
    else if (key === '2') handleAction({ type: 'decide', choice: 'keep' });
    else if (key === '3') handleAction({ type: 'decide', choice: 'contest' });
    else if (key === '4') handleAction({ type: 'decide', choice: 'release' });
    else if (key === 'b') sellCreel();
    else if (key === 's') G.screen = G.screen === 'shop' ? 'fish' : 'shop';
    else if (key === 'c') G.screen = G.screen === 'codex' ? 'fish' : 'codex';
    else if (key === 'o') G.screen = G.screen === 'orders' ? 'fish' : 'orders';
    else if (key === 'escape') G.screen = 'fish';
    else if (key === 'm') { G.muted = !G.muted; }
    else if (key === 'arrowleft') play.aimX = Math.max(0, play.aimX - 0.06);
    else if (key === 'arrowright') play.aimX = Math.min(1, play.aimX + 0.06);
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.key === ' ' || ev.key === 'Enter') {
      releaseAction();
      input.held = false; input.reeling = false;
    }
  });
  void sfx;
}
