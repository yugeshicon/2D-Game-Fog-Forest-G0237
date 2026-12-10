/**
 * Fog Forest (G0237) — Core 2D Game Engine, Physics, Fog Cycle & Level Loop
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.renderer = new FogForest.ForestRenderer(canvas);
      this.callbacks = callbacks || {};

      this.rafId = null;
      this.lastTimestamp = 0;
      this.status = 'idle'; // 'idle' | 'running' | 'paused' | 'ended'
      this.keys = new Set();
      this.touchDir = { x: 0, y: 0 };

      this.sim = null;
      this.hintTimeout = null;
    }

    startLevel(levelId) {
      this.stop();
      const level = FogForest.getLevelById(levelId);
      const C = FogForest.CONSTANTS;

      this.sim = {
        level,
        elapsed: 0,
        timeLeft: level.timeLimit,
        hearts: C.MAX_HEARTS,
        score: 0,
        oil: level.oil.start,
        maxOil: level.oil.max,
        oilRegenTimer: 0,
        flareRemaining: 0,
        flareCooldown: 0,
        sightRadius: level.fog.maxSightRadius,
        targetSightRadius: level.fog.maxSightRadius,
        visibilityRatio: 1,
        fogPhaseLabel: 'Parting Mist',
        squallTimer: 0,
        squallActive: false,
        wispDimTimer: 0,
        player: {
          x: level.start.x,
          y: level.start.y,
          radius: C.PLAYER_RADIUS,
          facing: 0,
          invulnTimer: 0
        },
        walls: level.walls.map((w) => ({ ...w })),
        gates: level.gates.map((g) => ({ ...g, open: false })),
        landmarks: level.landmarks.map((l) => ({ ...l, visited: false })),
        switches: level.switches.map((s) => ({ ...s, activated: false })),
        pickups: level.pickups.map((p) => ({ ...p, collected: false })),
        brambles: level.brambles.map((b) => ({ ...b })),
        mires: level.mires.map((m) => ({ ...m })),
        enemies: level.enemies.map((e) => ({
          ...e,
          x: e.waypoints[0].x,
          y: e.waypoints[0].y,
          wpIndex: 1,
          chasing: false
        })),
        exit: { ...level.exit },
        exitUnlocked: false,
        popups: [],
        shownHints: new Set()
      };

      this.keys.clear();
      this.touchDir = { x: 0, y: 0 };
      this.status = 'running';
      this.lastTimestamp = performance.now();

      if (level.guidedHints) {
        this._triggerHint('Use WASD / Arrows to explore. Spot Landmarks during Clearings!', 5000);
      } else if (level.id === 2) {
        this._triggerHint('Strict 3-Oil Cap! Attune 4 Landmarks & flip 2 Ward Switches.', 4500);
      } else {
        this._triggerHint('Whiteout Squalls ahead! Watch for Shadow Stalkers in the mist.', 4500);
      }

      this._notifyHud();
      this.renderer.render(this.sim);
      this.rafId = global.requestAnimationFrame((ts) => this._loop(ts));
    }

    pause() {
      if (this.status !== 'running') return;
      this.status = 'paused';
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.keys.clear();
      this.touchDir = { x: 0, y: 0 };
    }

    resume() {
      if (this.status !== 'paused') return;
      this.status = 'running';
      this.lastTimestamp = performance.now();
      this.rafId = global.requestAnimationFrame((ts) => this._loop(ts));
    }

    stop() {
      this.status = 'idle';
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.keys.clear();
      this.touchDir = { x: 0, y: 0 };
      if (this.hintTimeout) {
        global.clearTimeout(this.hintTimeout);
        this.hintTimeout = null;
      }
    }

    setKey(code, pressed) {
      if (pressed) {
        this.keys.add(code);
      } else {
        this.keys.delete(code);
      }
    }

    setTouchDirection(dx, dy) {
      this.touchDir = { x: dx, y: dy };
    }

    triggerFlare() {
      if (this.status !== 'running' || !this.sim) return false;
      const s = this.sim;
      if (s.flareCooldown > 0 || s.oil <= 0) {
        if (s.oil <= 0) {
          this._triggerHint('Out of Lantern Oil! Follow teal Landmark Echoes.', 2500);
        }
        return false;
      }

      s.oil -= 1;
      s.flareRemaining = FogForest.CONSTANTS.FLARE_DURATION;
      s.flareCooldown = FogForest.CONSTANTS.FLARE_COOLDOWN;
      FogForest.audio.playFlare();
      this._addPopup(s.player.x, s.player.y - 20, 'LANTERN FLARE!', '#f5b963');
      this._notifyHud();
      return true;
    }

    _loop(timestamp) {
      if (this.status !== 'running') return;

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      this._update(dt);

      if (this.status === 'running') {
        this.renderer.render(this.sim);
        this._notifyHud();
        this.rafId = global.requestAnimationFrame((ts) => this._loop(ts));
      }
    }

    _update(dt) {
      const s = this.sim;
      const C = FogForest.CONSTANTS;

      s.elapsed += dt;
      s.timeLeft = Math.max(0, s.timeLeft - dt);

      if (s.timeLeft <= 0) {
        this._endGame(false, 'Time expired — the forest shroud swallowed the trail.');
        return;
      }

      // Timers
      if (s.player.invulnTimer > 0) s.player.invulnTimer = Math.max(0, s.player.invulnTimer - dt);
      if (s.flareRemaining > 0) s.flareRemaining = Math.max(0, s.flareRemaining - dt);
      if (s.flareCooldown > 0) s.flareCooldown = Math.max(0, s.flareCooldown - dt);
      if (s.wispDimTimer > 0) s.wispDimTimer = Math.max(0, s.wispDimTimer - dt);

      // Level 1 gentle oil regeneration
      if (s.level.oil.passiveRegenInterval > 0 && s.oil < s.maxOil) {
        s.oilRegenTimer += dt;
        if (s.oilRegenTimer >= s.level.oil.passiveRegenInterval) {
          s.oilRegenTimer = 0;
          s.oil += 1;
          this._addPopup(s.player.x, s.player.y - 22, '+1 Lantern Oil', '#f5b963');
        }
      }

      // 1. Update Constantly Changing Visibility Cycle
      this._updateFogCycle(dt);

      // 2. Player Movement & Collision
      this._updatePlayer(dt);

      // 3. Enemies
      this._updateEnemies(dt);

      // 4. Objective, Switch, Pickup, Hazard, & Exit Checks
      this._checkInteractions();

      // 5. Update World Popups
      for (let i = s.popups.length - 1; i >= 0; i -= 1) {
        s.popups[i].y -= 22 * dt;
        s.popups[i].ttl -= dt;
        if (s.popups[i].ttl <= 0) s.popups.splice(i, 1);
      }
    }

    _updateFogCycle(dt) {
      const s = this.sim;
      const fogCfg = s.level.fog;

      // Occasional Whiteout Squalls in Level 2 & 3
      if (fogCfg.squallChance > 0) {
        s.squallTimer += dt;
        if (!s.squallActive && s.squallTimer > 14) {
          s.squallTimer = 0;
          if (Math.random() < fogCfg.squallChance + 0.35) {
            s.squallActive = true;
            this._triggerHint('Whiteout Squall! Follow Echo Pings or Flare!', 2600);
          }
        } else if (s.squallActive && s.squallTimer > 3.6) {
          s.squallActive = false;
          s.squallTimer = 0;
        }
      }

      const wave = 0.5 + 0.5 * Math.cos((s.elapsed / fogCfg.cycleSeconds) * Math.PI * 2);
      let effectiveRatio = wave;
      if (s.squallActive) {
        effectiveRatio = Math.min(effectiveRatio, 0.08);
      }
      if (s.wispDimTimer > 0) {
        effectiveRatio = Math.min(effectiveRatio, 0.2);
      }

      s.visibilityRatio = effectiveRatio;

      if (s.flareRemaining > 0) {
        s.targetSightRadius = fogCfg.flareRadius;
        s.fogPhaseLabel = 'Lantern Flare';
      } else {
        s.targetSightRadius =
          fogCfg.minSightRadius +
          (fogCfg.maxSightRadius - fogCfg.minSightRadius) * effectiveRatio;

        if (s.squallActive) {
          s.fogPhaseLabel = 'Whiteout Squall';
        } else if (effectiveRatio >= 0.7) {
          s.fogPhaseLabel = 'Parting Mist';
        } else if (effectiveRatio >= 0.4) {
          s.fogPhaseLabel = 'Drifting Haze';
        } else {
          s.fogPhaseLabel = 'Dense Shroud';
        }
      }

      // Smooth interpolation for atmospheric feel
      s.sightRadius += (s.targetSightRadius - s.sightRadius) * Math.min(1, dt * 5.5);

      // Level 1 guided hint when first dense shroud rolls in
      if (
        s.level.guidedHints &&
        effectiveRatio < 0.35 &&
        !s.shownHints.has('shroud')
      ) {
        s.shownHints.add('shroud');
        this._triggerHint('Fog thickening! Follow teal Echo Rings or press Space to Flare.', 4200);
      }
    }

    _updatePlayer(dt) {
      const s = this.sim;
      const C = FogForest.CONSTANTS;

      let ix = this.touchDir.x;
      let iy = this.touchDir.y;

      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) ix -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) ix += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) iy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) iy += 1;

      const mag = Math.hypot(ix, iy);
      if (mag > 0) {
        ix /= mag;
        iy /= mag;
        s.player.facing = Math.atan2(iy, ix);
      }

      // Check if wading in Mire Pool
      let inMire = false;
      for (const mire of s.mires) {
        if (Math.hypot(s.player.x - mire.x, s.player.y - mire.y) < mire.r) {
          inMire = true;
          break;
        }
      }

      const speed = C.PLAYER_SPEED * (inMire ? C.MIRE_SPEED_MULTIPLIER : 1);
      const blockers = [...s.walls, ...s.gates.filter((g) => !g.open)];

      // Move X and resolve
      s.player.x += ix * speed * dt;
      this._resolveCollisions(s.player, blockers);

      // Move Y and resolve
      s.player.y += iy * speed * dt;
      this._resolveCollisions(s.player, blockers);
    }

    _resolveCollisions(entity, blockers) {
      const C = FogForest.CONSTANTS;
      const minX = C.WALL_THICKNESS + entity.radius;
      const maxX = C.WORLD_WIDTH - C.WALL_THICKNESS - entity.radius;
      const minY = C.WALL_THICKNESS + entity.radius;
      const maxY = C.WORLD_HEIGHT - C.WALL_THICKNESS - entity.radius;

      entity.x = Math.max(minX, Math.min(maxX, entity.x));
      entity.y = Math.max(minY, Math.min(maxY, entity.y));

      for (const rect of blockers) {
        const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
        const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < entity.radius * entity.radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = entity.radius - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            // Fallback push out if center is inside rect
            entity.y = rect.y - entity.radius;
          }
        }
      }
    }

    _updateEnemies(dt) {
      const s = this.sim;
      for (const enemy of s.enemies) {
        let targetX;
        let targetY;
        let moveSpeed = enemy.speed;

        if (enemy.kind === 'stalker') {
          const distToPlayer = Math.hypot(s.player.x - enemy.x, s.player.y - enemy.y);
          const detectRange = s.flareRemaining > 0 ? enemy.aggroRadius * 1.25 : enemy.aggroRadius;
          if (distToPlayer < detectRange) {
            enemy.chasing = true;
            targetX = s.player.x;
            targetY = s.player.y;
            moveSpeed = enemy.speed * 1.12;
          } else {
            enemy.chasing = false;
          }
        }

        if (!enemy.chasing) {
          const wp = enemy.waypoints[enemy.wpIndex];
          targetX = wp.x;
          targetY = wp.y;
          if (Math.hypot(targetX - enemy.x, targetY - enemy.y) < 6) {
            enemy.wpIndex = (enemy.wpIndex + 1) % enemy.waypoints.length;
          }
        }

        const dx = targetX - enemy.x;
        const dy = targetY - enemy.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1) {
          enemy.x += (dx / dist) * moveSpeed * dt;
          enemy.y += (dy / dist) * moveSpeed * dt;
          if (enemy.kind === 'stalker') {
            this._resolveCollisions(enemy, s.walls);
          }
        }
      }
    }

    _checkInteractions() {
      const s = this.sim;
      const C = FogForest.CONSTANTS;
      const px = s.player.x;
      const py = s.player.y;

      // 1. Landmarks
      for (const lm of s.landmarks) {
        if (!lm.visited && Math.hypot(px - lm.x, py - lm.y) <= C.LANDMARK_RADIUS + s.player.radius) {
          lm.visited = true;
          s.score += 150;
          FogForest.audio.playLandmark();
          this._addPopup(lm.x, lm.y - 24, `+150 ${lm.name}`, '#79e6b3');
          this._triggerHint(`Landmark attuned: ${lm.name}!`, 2600);
          this._evaluateUnlockState();
        }
      }

      // 2. Runic Switches
      for (const sw of s.switches) {
        if (!sw.activated && Math.hypot(px - sw.x, py - sw.y) <= C.SWITCH_RADIUS + s.player.radius) {
          sw.activated = true;
          s.score += 200;
          FogForest.audio.playSwitch();
          this._addPopup(sw.x, sw.y - 24, `+200 ${sw.name}`, '#f5b963');
          this._triggerHint(`Ward Switch activated: ${sw.name}!`, 2600);
          this._evaluateUnlockState();
        }
      }

      // 3. Oil Pickups
      for (const p of s.pickups) {
        if (!p.collected && Math.hypot(px - p.x, py - p.y) <= C.PICKUP_RADIUS + s.player.radius) {
          if (s.oil < s.maxOil) {
            p.collected = true;
            s.oil = Math.min(s.maxOil, s.oil + 1);
            s.score += 75;
            FogForest.audio.playPickup();
            this._addPopup(p.x, p.y - 20, '+1 Lantern Oil', '#f5b963');
          } else if (!s.shownHints.has('oilFull')) {
            s.shownHints.add('oilFull');
            this._triggerHint('Lantern Oil already at cap! Save Flasks for later.', 2200);
          }
        }
      }

      // 4. Hazards (Brambles & Enemies)
      if (s.player.invulnTimer <= 0) {
        for (const bramble of s.brambles) {
          if (Math.hypot(px - bramble.x, py - bramble.y) < bramble.r + s.player.radius - 4) {
            this._damagePlayer('Caught in poisoned brambles!', bramble.x, bramble.y);
            if (this.status !== 'running') return;
            break;
          }
        }
      }

      if (s.player.invulnTimer <= 0) {
        for (const enemy of s.enemies) {
          if (Math.hypot(px - enemy.x, py - enemy.y) < enemy.radius + s.player.radius - 2) {
            if (enemy.kind === 'wisp') {
              s.wispDimTimer = 1.6;
              this._damagePlayer('Struck by a Mist Wisp — lantern dimmed!', enemy.x, enemy.y);
            } else {
              this._damagePlayer('Ambushed by a Shadow Stalker!', enemy.x, enemy.y);
            }
            if (this.status !== 'running') return;
            break;
          }
        }
      }

      // 5. Sanctuary Exit
      if (s.exitUnlocked && Math.hypot(px - s.exit.x, py - s.exit.y) <= C.EXIT_RADIUS + s.player.radius) {
        this._handleVictory();
      }
    }

    _evaluateUnlockState() {
      const s = this.sim;
      const allLandmarks = s.landmarks.every((l) => l.visited);
      const allSwitches = s.switches.every((sw) => sw.activated);

      // Open Spirit Gates once all switches are activated
      if (allSwitches && s.gates.some((g) => !g.open)) {
        for (const g of s.gates) g.open = true;
        FogForest.audio.playGateOpen();
        this._triggerHint('All Ward Switches active — Spirit Gates lowered!', 3200);
      }

      if (!s.exitUnlocked && allLandmarks && allSwitches) {
        s.exitUnlocked = true;
        FogForest.audio.playGateOpen();
        this._triggerHint(`Sanctuary Attuned! Reach ${s.exit.label} to escape!`, 4000);
      }
    }

    _damagePlayer(reason, sourceX, sourceY) {
      const s = this.sim;
      s.hearts -= 1;
      s.player.invulnTimer = FogForest.CONSTANTS.INVULN_DURATION;
      FogForest.audio.playHurt();
      this._addPopup(s.player.x, s.player.y - 22, '-1 Sanity', '#e26464');

      // Gentle knockback away from hazard
      const dx = s.player.x - sourceX;
      const dy = s.player.y - sourceY;
      const dist = Math.hypot(dx, dy) || 1;
      s.player.x += (dx / dist) * 18;
      s.player.y += (dy / dist) * 18;
      this._resolveCollisions(s.player, [...s.walls, ...s.gates.filter((g) => !g.open)]);

      if (s.hearts <= 0) {
        this._endGame(false, reason);
      } else {
        this._triggerHint(`${reason} (${s.hearts} Sanity left)`, 2600);
      }
    }

    _handleVictory() {
      const s = this.sim;
      const timeBonus = Math.round(s.timeLeft) * 15;
      const healthBonus = s.hearts * 120;
      const oilBonus = s.oil * 80;
      const clearBonus = s.level.id * 300;
      const totalScore = s.score + timeBonus + healthBonus + oilBonus + clearBonus;

      let stars = 1;
      if (s.hearts >= 2 || s.timeLeft >= s.level.parTimeLeft * 0.5) stars = 2;
      if (s.hearts === FogForest.CONSTANTS.MAX_HEARTS && s.timeLeft >= s.level.parTimeLeft) {
        stars = 3;
      }

      this._endGame(true, null, {
        levelId: s.level.id,
        score: totalScore,
        timeLeft: Math.round(s.timeLeft),
        hearts: s.hearts,
        landmarksDone: s.landmarks.length,
        landmarksTotal: s.landmarks.length,
        stars
      });
    }

    _endGame(won, failureReason, winPayload) {
      this.status = 'ended';
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.renderer.render(this.sim);
      this._notifyHud();

      if (won) {
        FogForest.audio.playWin();
        if (this.callbacks.onWin) this.callbacks.onWin(winPayload);
      } else {
        FogForest.audio.playGameOver();
        if (this.callbacks.onLose) {
          this.callbacks.onLose({
            levelId: this.sim.level.id,
            reason: failureReason,
            landmarksDone: this.sim.landmarks.filter((l) => l.visited).length,
            landmarksTotal: this.sim.landmarks.length,
            score: this.sim.score
          });
        }
      }
    }

    _addPopup(x, y, text, color) {
      if (!this.sim) return;
      this.sim.popups.push({ x, y, text, color, ttl: 1.3 });
    }

    _triggerHint(message, durationMs) {
      if (this.hintTimeout) global.clearTimeout(this.hintTimeout);
      if (this.callbacks.onHint) this.callbacks.onHint(message);
      this.hintTimeout = global.setTimeout(() => {
        if (this.callbacks.onHint) this.callbacks.onHint(null);
      }, durationMs);
    }

    _notifyHud() {
      if (!this.sim || !this.callbacks.onHudUpdate) return;
      const s = this.sim;
      this.callbacks.onHudUpdate({
        levelId: s.level.id,
        levelName: s.level.name,
        hearts: s.hearts,
        maxHearts: FogForest.CONSTANTS.MAX_HEARTS,
        timeLeft: s.timeLeft,
        score: s.score,
        visibilityPct: Math.round(s.visibilityRatio * 100),
        fogPhaseLabel: s.fogPhaseLabel,
        squallActive: s.squallActive,
        landmarksDone: s.landmarks.filter((l) => l.visited).length,
        landmarksTotal: s.landmarks.length,
        switchesDone: s.switches.filter((sw) => sw.activated).length,
        switchesTotal: s.switches.length,
        exitUnlocked: s.exitUnlocked,
        exitLabel: s.exit.label,
        oil: s.oil,
        maxOil: s.maxOil,
        flareActive: s.flareRemaining > 0
      });
    }
  }

  FogForest.GameEngine = GameEngine;
})(window);
