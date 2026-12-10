/**
 * Fog Forest (G0237) — Atmospheric 2D Canvas Renderer & Dynamic Fog Mask
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  class ForestRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      const { WORLD_WIDTH, WORLD_HEIGHT } = FogForest.CONSTANTS;
      this.width = WORLD_WIDTH;
      this.height = WORLD_HEIGHT;

      // Offscreen fog mask canvas for smooth radial lantern cutouts
      this.fogCanvas = document.createElement('canvas');
      this.fogCanvas.width = WORLD_WIDTH;
      this.fogCanvas.height = WORLD_HEIGHT;
      this.fogCtx = this.fogCanvas.getContext('2d');

      // Pre-seeded ambient forest floor details (moss spots & fog wisps)
      this.floorDetails = this._generateFloorDetails();
      this.fogWisps = this._generateFogWisps();
    }

    _generateFloorDetails() {
      const items = [];
      for (let i = 0; i < 65; i += 1) {
        const seed = (i * 9301 + 49297) % 233280;
        const r1 = seed / 233280;
        const r2 = ((seed * 7 + 13) % 233280) / 233280;
        const r3 = ((seed * 13 + 37) % 233280) / 233280;
        items.push({
          x: 36 + r1 * (this.width - 72),
          y: 36 + r2 * (this.height - 72),
          r: 10 + r3 * 28,
          alpha: 0.16 + r3 * 0.18
        });
      }
      return items;
    }

    _generateFogWisps() {
      const wisps = [];
      for (let i = 0; i < 16; i += 1) {
        wisps.push({
          x: (i * 137) % this.width,
          y: (i * 89 + 40) % this.height,
          rx: 95 + (i % 4) * 35,
          ry: 38 + (i % 3) * 18,
          speedX: 10 + (i % 5) * 4,
          speedY: (i % 2 === 0 ? 1 : -1) * (3 + (i % 3) * 2),
          alpha: 0.04 + (i % 3) * 0.025
        });
      }
      return wisps;
    }

    render(sim) {
      const ctx = this.ctx;
      const { COLORS, WALL_THICKNESS } = FogForest.CONSTANTS;

      // 1. Forest Floor
      ctx.fillStyle = COLORS.floorBase;
      ctx.fillRect(0, 0, this.width, this.height);

      for (const patch of this.floorDetails) {
        ctx.fillStyle = `rgba(26, 48, 39, ${patch.alpha})`;
        ctx.beginPath();
        ctx.ellipse(patch.x, patch.y, patch.r, patch.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Mire Pools (slow movement zones)
      for (const mire of sim.mires) {
        this._drawMire(ctx, mire, sim.elapsed);
      }

      // 3. Bramble Hazards
      for (const bramble of sim.brambles) {
        this._drawBramble(ctx, bramble, sim.elapsed);
      }

      // 4. Perimeter & Interior Thicket Walls
      this._drawWalls(ctx, sim.walls, WALL_THICKNESS);

      // 5. Spirit Gates
      for (const gate of sim.gates) {
        if (!gate.open) {
          this._drawGate(ctx, gate, sim.elapsed);
        }
      }

      // 6. Sanctuary Exit
      this._drawExit(ctx, sim.exit, sim.exitUnlocked, sim.elapsed);

      // 7. Landmarks
      for (const lm of sim.landmarks) {
        this._drawLandmark(ctx, lm, sim.elapsed);
      }

      // 8. Runic Switches
      for (const sw of sim.switches) {
        this._drawSwitch(ctx, sw, sim.elapsed);
      }

      // 9. Oil Pickups
      for (const pickup of sim.pickups) {
        if (!pickup.collected) {
          this._drawPickup(ctx, pickup, sim.elapsed);
        }
      }

      // 10. Enemies (Mist Wisps & Shadow Stalkers)
      for (const enemy of sim.enemies) {
        this._drawEnemy(ctx, enemy, sim.elapsed);
      }

      // 11. Player Wanderer
      this._drawPlayer(ctx, sim.player, sim.elapsed, sim.flareRemaining > 0);

      // 12. Dynamic Shifting Fog Mask
      this._drawFogLayer(ctx, sim);

      // 13. Above-Fog Navigation Cues: Landmark Echo Pings & Directional Glints
      this._drawEchoCues(ctx, sim);

      // 14. Floating World Popups
      this._drawPopups(ctx, sim.popups);
    }

    _drawMire(ctx, mire, time) {
      const grad = ctx.createRadialGradient(mire.x, mire.y, 4, mire.x, mire.y, mire.r);
      grad.addColorStop(0, 'rgba(20, 48, 52, 0.92)');
      grad.addColorStop(0.75, 'rgba(18, 38, 42, 0.72)');
      grad.addColorStop(1, 'rgba(18, 38, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mire.x, mire.y, mire.r, 0, Math.PI * 2);
      ctx.fill();

      const pulse = (time * 0.7) % 1;
      ctx.strokeStyle = `rgba(92, 165, 173, ${(1 - pulse) * 0.35})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mire.x, mire.y, mire.r * (0.25 + pulse * 0.65), 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawBramble(ctx, bramble, time) {
      const pulse = 0.85 + Math.sin(time * 3 + bramble.x) * 0.15;
      ctx.save();
      ctx.translate(bramble.x, bramble.y);

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, bramble.r);
      grad.addColorStop(0, 'rgba(128, 38, 48, 0.8)');
      grad.addColorStop(1, 'rgba(65, 18, 25, 0.25)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, bramble.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(214, 88, 98, ${0.72 * pulse})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const angle = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * -bramble.r * 0.8, Math.sin(angle) * -bramble.r * 0.8);
        ctx.lineTo(Math.cos(angle) * bramble.r * 0.8, Math.sin(angle) * bramble.r * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawWalls(ctx, walls, thickness) {
      // Perimeter border
      ctx.fillStyle = '#060d0a';
      ctx.fillRect(0, 0, this.width, thickness);
      ctx.fillRect(0, this.height - thickness, this.width, thickness);
      ctx.fillRect(0, 0, thickness, this.height);
      ctx.fillRect(this.width - thickness, 0, thickness, this.height);

      ctx.strokeStyle = '#1d362d';
      ctx.lineWidth = 2;
      ctx.strokeRect(thickness, thickness, this.width - thickness * 2, this.height - thickness * 2);

      // Interior thicket obstacles
      for (const w of walls) {
        ctx.fillStyle = '#07110e';
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.strokeStyle = '#213f34';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

        // Subtle tree canopy crowns inside thickets
        const step = 36;
        for (let cx = w.x + 18; cx < w.x + w.w - 6; cx += step) {
          for (let cy = w.y + 18; cy < w.y + w.h - 6; cy += step) {
            ctx.fillStyle = 'rgba(27, 56, 45, 0.52)';
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    _drawGate(ctx, gate, time) {
      const shimmer = 0.65 + Math.sin(time * 4.5) * 0.25;
      ctx.save();
      ctx.fillStyle = `rgba(148, 48, 66, ${0.42 * shimmer})`;
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);

      ctx.strokeStyle = `rgba(235, 108, 126, ${0.85 * shimmer})`;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(gate.x + 1, gate.y + 1, gate.w - 2, gate.h - 2);

      // Rune bars
      ctx.beginPath();
      const vertical = gate.h > gate.w;
      if (vertical) {
        for (let y = gate.y + 10; y < gate.y + gate.h; y += 12) {
          ctx.moveTo(gate.x + 4, y);
          ctx.lineTo(gate.x + gate.w - 4, y);
        }
      } else {
        for (let x = gate.x + 10; x < gate.x + gate.w; x += 14) {
          ctx.moveTo(x, gate.y + 4);
          ctx.lineTo(x, gate.y + gate.h - 4);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawExit(ctx, exit, unlocked, time) {
      ctx.save();
      ctx.translate(exit.x, exit.y);

      const pulse = 0.8 + Math.sin(time * 3.5) * 0.2;
      const color = unlocked ? '102, 235, 165' : '110, 138, 128';

      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      halo.addColorStop(0, `rgba(${color}, ${unlocked ? 0.55 * pulse : 0.22})`);
      halo.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // Sanctuary archway stone ring
      ctx.strokeStyle = unlocked ? '#6cf0b3' : '#587068';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = unlocked ? 'rgba(108, 240, 179, 0.35)' : 'rgba(60, 75, 70, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawLandmark(ctx, lm, time) {
      ctx.save();
      ctx.translate(lm.x, lm.y);

      const color = lm.visited ? '#79e6b3' : '#57c7b6';
      const glowAlpha = lm.visited ? 0.28 : 0.42 + Math.sin(time * 2.8) * 0.14;

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
      grad.addColorStop(0, lm.visited ? `rgba(121, 230, 179, ${glowAlpha})` : `rgba(87, 199, 182, ${glowAlpha})`);
      grad.addColorStop(1, 'rgba(87, 199, 182, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      // Distinct silhouette by landmark kind
      ctx.strokeStyle = color;
      ctx.fillStyle = '#132622';
      ctx.lineWidth = 2;

      if (lm.kind === 'cairn') {
        ctx.beginPath();
        ctx.ellipse(0, 6, 11, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -1, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -7, 5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (lm.kind === 'bell') {
        ctx.beginPath();
        ctx.moveTo(-9, 10);
        ctx.lineTo(-9, -10);
        ctx.lineTo(9, -10);
        ctx.lineTo(9, 10);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, -2, 5, Math.PI, 0);
        ctx.lineTo(6, 4);
        ctx.lineTo(-6, 4);
        ctx.closePath();
        ctx.fill();
      } else if (lm.kind === 'obelisk') {
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(7, 8);
        ctx.lineTo(-7, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Shrine
        ctx.fillRect(-8, -6, 16, 15);
        ctx.strokeRect(-8, -6, 16, 15);
        ctx.beginPath();
        ctx.moveTo(-11, -6);
        ctx.lineTo(0, -14);
        ctx.lineTo(11, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (lm.visited) {
        ctx.fillStyle = '#79e6b3';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✓', 0, -17);
      }

      ctx.restore();
    }

    _drawSwitch(ctx, sw, time) {
      ctx.save();
      ctx.translate(sw.x, sw.y);

      const rot = sw.activated ? time * 0.8 : time * 1.6;
      const color = sw.activated ? '#66cf8e' : '#f5b963';

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.restore();

      ctx.fillStyle = sw.activated ? 'rgba(102, 207, 142, 0.4)' : 'rgba(245, 185, 99, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawPickup(ctx, pickup, time) {
      const bob = Math.sin(time * 4 + pickup.x) * 2.5;
      ctx.save();
      ctx.translate(pickup.x, pickup.y + bob);

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      glow.addColorStop(0, 'rgba(245, 185, 99, 0.65)');
      glow.addColorStop(1, 'rgba(245, 185, 99, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f5b963';
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-5, -6, 10, 12, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18241e';
      ctx.fillRect(-3, -9, 6, 3);
      ctx.restore();
    }

    _drawEnemy(ctx, enemy, time) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);

      if (enemy.kind === 'wisp') {
        const pulse = 0.85 + Math.sin(time * 5 + enemy.x) * 0.15;
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, enemy.radius * 1.9);
        grad.addColorStop(0, 'rgba(185, 210, 255, 0.95)');
        grad.addColorStop(0.5, 'rgba(120, 160, 255, 0.45)');
        grad.addColorStop(1, 'rgba(120, 160, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.9 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e8f0ff';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Shadow Stalker
        if (enemy.chasing) {
          ctx.strokeStyle = 'rgba(226, 92, 106, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, enemy.radius + 8 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#140c11';
        ctx.strokeStyle = '#e25c6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing eyes
        ctx.fillStyle = '#ff7b88';
        ctx.beginPath();
        ctx.arc(-4.5, -2, 2.3, 0, Math.PI * 2);
        ctx.arc(4.5, -2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawPlayer(ctx, player, time, flareActive) {
      ctx.save();
      ctx.translate(player.x, player.y);

      // Blink when invulnerable after taking damage
      if (player.invulnTimer > 0 && Math.floor(time * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Warm lantern aura
      const auraR = flareActive ? 46 : 26;
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR);
      aura.addColorStop(0, flareActive ? 'rgba(255, 220, 130, 0.65)' : 'rgba(245, 185, 99, 0.35)');
      aura.addColorStop(1, 'rgba(245, 185, 99, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Cloak body
      ctx.fillStyle = '#d4e2db';
      ctx.strokeStyle = '#172922';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lantern held in facing direction
      const lx = Math.cos(player.facing) * (player.radius - 1);
      const ly = Math.sin(player.facing) * (player.radius - 1);
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawFogLayer(ctx, sim) {
      const fctx = this.fogCtx;
      const { player, sightRadius, visibilityRatio, flareRemaining, elapsed } = sim;

      fctx.clearRect(0, 0, this.width, this.height);

      // Base darkness scales inversely with visibilityRatio
      const baseOpacity = flareRemaining > 0
        ? 0.62
        : 0.96 - visibilityRatio * 0.48;

      fctx.fillStyle = `rgba(4, 10, 8, ${baseOpacity.toFixed(3)})`;
      fctx.fillRect(0, 0, this.width, this.height);

      // Cut out lantern sight circle using destination-out
      fctx.globalCompositeOperation = 'destination-out';
      const innerR = Math.max(24, sightRadius * 0.28);
      const cutGrad = fctx.createRadialGradient(
        player.x,
        player.y,
        innerR,
        player.x,
        player.y,
        sightRadius
      );
      cutGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      cutGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.85)');
      cutGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.35)');
      cutGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      fctx.fillStyle = cutGrad;
      fctx.beginPath();
      fctx.arc(player.x, player.y, sightRadius, 0, Math.PI * 2);
      fctx.fill();

      // During Flare, reveal landmarks & switches gently across the map
      if (flareRemaining > 0) {
        const pulseFade = Math.min(1, flareRemaining / 0.8);
        for (const lm of sim.landmarks) {
          const g = fctx.createRadialGradient(lm.x, lm.y, 8, lm.x, lm.y, 70);
          g.addColorStop(0, `rgba(0, 0, 0, ${0.85 * pulseFade})`);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          fctx.fillStyle = g;
          fctx.beginPath();
          fctx.arc(lm.x, lm.y, 70, 0, Math.PI * 2);
          fctx.fill();
        }
        for (const sw of sim.switches) {
          const g = fctx.createRadialGradient(sw.x, sw.y, 8, sw.x, sw.y, 62);
          g.addColorStop(0, `rgba(0, 0, 0, ${0.85 * pulseFade})`);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          fctx.fillStyle = g;
          fctx.beginPath();
          fctx.arc(sw.x, sw.y, 62, 0, Math.PI * 2);
          fctx.fill();
        }
      }

      fctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.fogCanvas, 0, 0);

      // Drifting mist wisps overlay
      for (const w of this.fogWisps) {
        const wx = ((w.x + elapsed * w.speedX) % (this.width + 200)) - 100;
        const wy = ((w.y + elapsed * w.speedY + this.height) % this.height);
        ctx.fillStyle = `rgba(175, 205, 195, ${w.alpha * (1.25 - visibilityRatio * 0.5)})`;
        ctx.beginPath();
        ctx.ellipse(wx, wy, w.rx, w.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawEchoCues(ctx, sim) {
      const { player, sightRadius, elapsed, flareRemaining } = sim;

      // 1. Landmark echo rings (subtle ripples visible through dense fog)
      for (const lm of sim.landmarks) {
        if (lm.visited) continue;
        const phase = (elapsed * 0.55 + (lm.x * 0.01)) % 1;
        const ringR = 14 + phase * 42;
        const alpha = (1 - phase) * (flareRemaining > 0 ? 0.65 : 0.36);

        ctx.strokeStyle = `rgba(87, 199, 182, ${alpha})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(lm.x, lm.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Switch echo cues if landmarks are already visited or flaring
      for (const sw of sim.switches) {
        if (sw.activated) continue;
        const phase = (elapsed * 0.6 + (sw.y * 0.01)) % 1;
        const ringR = 12 + phase * 34;
        const alpha = (1 - phase) * (flareRemaining > 0 ? 0.65 : 0.25);

        ctx.strokeStyle = `rgba(245, 185, 99, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Compass Edge Bearing Glint toward nearest active objective
      const target = this._findNearestObjective(sim);
      if (target) {
        const dx = target.x - player.x;
        const dy = target.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > sightRadius * 0.75) {
          const angle = Math.atan2(dy, dx);
          const glintDist = Math.min(sightRadius * 0.84, dist - 20);
          const gx = player.x + Math.cos(angle) * glintDist;
          const gy = player.y + Math.sin(angle) * glintDist;

          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(angle);
          ctx.fillStyle = target.color;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -4.5);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-5, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    _findNearestObjective(sim) {
      const candidates = [];
      for (const lm of sim.landmarks) {
        if (!lm.visited) candidates.push({ x: lm.x, y: lm.y, color: '#57c7b6' });
      }
      if (candidates.length === 0) {
        for (const sw of sim.switches) {
          if (!sw.activated) candidates.push({ x: sw.x, y: sw.y, color: '#f5b963' });
        }
      }
      if (candidates.length === 0 && sim.exitUnlocked) {
        candidates.push({ x: sim.exit.x, y: sim.exit.y, color: '#6cf0b3' });
      }
      if (candidates.length === 0) return null;

      let best = candidates[0];
      let bestDist = Infinity;
      for (const c of candidates) {
        const d = Math.hypot(c.x - sim.player.x, c.y - sim.player.y);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      return best;
    }

    _drawPopups(ctx, popups) {
      for (const p of popups) {
        const alpha = Math.max(0, Math.min(1, p.ttl / 0.5));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '600 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#07100d';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }
  }

  FogForest.ForestRenderer = ForestRenderer;
})(window);
