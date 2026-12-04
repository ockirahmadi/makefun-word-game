// Input: clicks are wired per tile by the renderer; this file owns the keyboard
// shortcuts and the pause-on-hidden-tab behaviour.
import { SCREEN_PAUSED, SCREEN_PLAY } from './engine.js';

export function createInput(game, handlers) {
  function onKey(event) {
    if (event.key === 'h' || event.key === 'H') {
      handlers.onHint();
    } else if (event.key === 's' || event.key === 'S') {
      handlers.onShuffle();
    } else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSED) handlers.onPause();
    } else if (event.key === 'Enter' || event.key === ' ') {
      const active = document.activeElement;
      if (active && (active.tagName === 'BUTTON')) return; // the button takes it
      handlers.onConfirm();
    }
  }

  function onVisibility() {
    if (document.hidden && game.screen === SCREEN_PLAY) handlers.onPause();
  }

  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  return {
    destroy() {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
