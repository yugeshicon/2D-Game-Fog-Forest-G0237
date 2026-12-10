/**
 * Fog Forest (G0237) — Application Bootstrapper
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    let ui = null;

    const engine = new FogForest.GameEngine(canvas, {
      onHudUpdate: (hud) => ui && ui.updateHud(hud),
      onHint: (msg) => ui && ui.showHint(msg),
      onWin: (payload) => ui && ui.handleLevelWin(payload),
      onLose: (payload) => ui && ui.handleGameOver(payload)
    });

    ui = new FogForest.GameUI(engine);
    ui.init();

    // Expose read-only diagnostic handle for testing/inspection
    FogForest.app = { engine, ui };
  });
})(window);
