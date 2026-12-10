/**
 * Fog Forest (G0237) — Procedural Web Audio Synthesizer
 * Generates eerie chimes, lantern flares, switch thunks, and feedback tones
 * with zero external asset dependencies.
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    isMuted() {
      return this.muted;
    }

    _ensureContext() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.2, gain = 0.12, delay = 0 }) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.015);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playUiClick() {
      this._tone({ freq: 520, endFreq: 380, type: 'triangle', duration: 0.07, gain: 0.06 });
    }

    playFlare() {
      this._tone({ freq: 240, endFreq: 680, type: 'sine', duration: 0.32, gain: 0.12 });
      this._tone({ freq: 480, endFreq: 960, type: 'triangle', duration: 0.22, gain: 0.07, delay: 0.04 });
    }

    playLandmark() {
      this._tone({ freq: 392, type: 'sine', duration: 0.28, gain: 0.11 });
      this._tone({ freq: 523.25, type: 'sine', duration: 0.34, gain: 0.11, delay: 0.09 });
      this._tone({ freq: 659.25, type: 'triangle', duration: 0.42, gain: 0.09, delay: 0.18 });
    }

    playSwitch() {
      this._tone({ freq: 180, endFreq: 310, type: 'sawtooth', duration: 0.18, gain: 0.08 });
      this._tone({ freq: 440, type: 'sine', duration: 0.28, gain: 0.09, delay: 0.1 });
    }

    playPickup() {
      this._tone({ freq: 587.33, endFreq: 880, type: 'sine', duration: 0.2, gain: 0.09 });
    }

    playGateOpen() {
      this._tone({ freq: 220, type: 'triangle', duration: 0.35, gain: 0.1 });
      this._tone({ freq: 330, type: 'sine', duration: 0.4, gain: 0.1, delay: 0.12 });
      this._tone({ freq: 440, type: 'sine', duration: 0.5, gain: 0.1, delay: 0.24 });
    }

    playHurt() {
      this._tone({ freq: 160, endFreq: 65, type: 'sawtooth', duration: 0.28, gain: 0.14 });
    }

    playWin() {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        this._tone({ freq: n, type: 'sine', duration: 0.45, gain: 0.1, delay: idx * 0.1 });
      });
    }

    playGameOver() {
      const notes = [246.94, 220, 185, 146.83];
      notes.forEach((n, idx) => {
        this._tone({ freq: n, type: 'triangle', duration: 0.38, gain: 0.1, delay: idx * 0.13 });
      });
    }
  }

  FogForest.audio = new SoundEngine();
})(window);
