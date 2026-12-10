/**
 * Fog Forest (G0237) — Global Constants & Configuration
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  FogForest.CONSTANTS = {
    WORLD_WIDTH: 960,
    WORLD_HEIGHT: 600,
    WALL_THICKNESS: 24,
    PLAYER_RADIUS: 13,
    PLAYER_SPEED: 185,
    MIRE_SPEED_MULTIPLIER: 0.58,
    MAX_HEARTS: 3,
    INVULN_DURATION: 1.4,
    FLARE_DURATION: 2.6,
    FLARE_COOLDOWN: 0.6,
    LANDMARK_RADIUS: 22,
    SWITCH_RADIUS: 20,
    PICKUP_RADIUS: 16,
    EXIT_RADIUS: 26,
    STORAGE_KEY: 'fog_forest_g0237_save_v1',

    COLORS: {
      floorBase: '#0d1915',
      floorMoss: '#13241e',
      floorTrail: '#1a2d26',
      wallFill: '#07100d',
      wallEdge: '#1f3a31',
      bramble: '#5b232a',
      brambleThorn: '#a84550',
      mire: '#162c30',
      mireRipple: '#2c5b63',
      landmarkIdle: '#45b5a5',
      landmarkDone: '#79e6b3',
      switchIdle: '#d89b44',
      switchDone: '#66cf8e',
      gateSealed: '#8d3e4c',
      pickupOil: '#f5b963',
      exitLocked: '#4e635c',
      exitOpen: '#6cf0b3',
      playerCloak: '#d6e3dc',
      playerLantern: '#f5b963',
      enemyWisp: '#9fb8ff',
      enemyStalker: '#e25c6a'
    }
  };
})(window);
