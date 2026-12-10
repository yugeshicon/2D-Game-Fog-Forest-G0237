/**
 * Fog Forest (G0237) — UI Controller, Navigation, HUD & Input Bindings
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  class GameUI {
    constructor(engine) {
      this.engine = engine;
      this.activeScreen = 'menu';
      this.currentLevelId = 1;
      this.helpReturnScreen = 'menu';
      this.helpReopenPause = false;

      this._cacheElements();
      this._bindEvents();
    }

    _cacheElements() {
      this.screens = {
        menu: document.getElementById('screen-menu'),
        intro: document.getElementById('screen-intro'),
        levels: document.getElementById('screen-levels'),
        help: document.getElementById('screen-help'),
        game: document.getElementById('screen-game'),
        victory: document.getElementById('screen-victory')
      };

      this.overlays = {
        pause: document.getElementById('overlay-pause'),
        complete: document.getElementById('overlay-complete'),
        gameover: document.getElementById('overlay-gameover'),
        confirm: document.getElementById('overlay-confirm')
      };

      this.announcer = document.getElementById('sr-announcer');

      // Menu
      this.menuStatCleared = document.getElementById('menu-stat-cleared');
      this.menuStatStars = document.getElementById('menu-stat-stars');
      this.menuStatScore = document.getElementById('menu-stat-score');
      this.btnMenuPlay = document.getElementById('btn-menu-play');
      this.btnMenuPlayLabel = document.getElementById('btn-menu-play-label');
      this.btnMenuAudio = document.getElementById('btn-menu-audio');
      this.menuAudioIcon = document.getElementById('menu-audio-icon');
      this.menuAudioLabel = document.getElementById('menu-audio-label');

      // Levels
      this.levelsOverallProgress = document.getElementById('levels-overall-progress');
      this.levelsGrid = document.getElementById('levels-grid');

      // HUD
      this.hudLevelBadge = document.getElementById('hud-level-badge');
      this.hudLevelName = document.getElementById('hud-level-name');
      this.hudHearts = document.getElementById('hud-hearts');
      this.hudTimer = document.getElementById('hud-timer');
      this.hudScore = document.getElementById('hud-score');
      this.hudFogPhase = document.getElementById('hud-fog-phase');
      this.hudVisibilityPct = document.getElementById('hud-visibility-pct');
      this.hudVisibilityFill = document.getElementById('hud-visibility-fill');
      this.hudLandmarksCount = document.getElementById('hud-landmarks-count');
      this.hudObjSwitches = document.getElementById('hud-obj-switches');
      this.hudSwitchesCount = document.getElementById('hud-switches-count');
      this.hudObjExit = document.getElementById('hud-obj-exit');
      this.hudExitStatus = document.getElementById('hud-exit-status');
      this.hudOilText = document.getElementById('hud-oil-text');
      this.hudOilPips = document.getElementById('hud-oil-pips');
      this.hudHint = document.getElementById('hud-hint');
      this.hudHintText = document.getElementById('hud-hint-text');
      this.btnHudFlare = document.getElementById('btn-hud-flare');
      this.btnHudAudio = document.getElementById('btn-hud-audio');
      this.canvas = document.getElementById('game-canvas');

      // Complete overlay
      this.completeTitle = document.getElementById('complete-title');
      this.completeStars = document.getElementById('complete-stars');
      this.completeUnlockBanner = document.getElementById('complete-unlock-banner');
      this.completeTime = document.getElementById('complete-time');
      this.completeLandmarks = document.getElementById('complete-landmarks');
      this.completeHealth = document.getElementById('complete-health');
      this.completeScore = document.getElementById('complete-score');
      this.btnCompleteNext = document.getElementById('btn-complete-next');

      // Game Over overlay
      this.gameoverReason = document.getElementById('gameover-reason');
      this.gameoverLandmarks = document.getElementById('gameover-landmarks');
      this.gameoverScore = document.getElementById('gameover-score');

      // Victory screen
      this.victoryTotalScore = document.getElementById('victory-total-score');
      this.victoryTotalStars = document.getElementById('victory-total-stars');
      this.victoryRank = document.getElementById('victory-rank');
      this.victoryLevelsList = document.getElementById('victory-levels-list');
    }

    _bindEvents() {
      // Generic [data-nav] buttons
      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          FogForest.audio.playUiClick();
          this.showScreen(btn.dataset.nav);
        });
      });

      // Main Menu
      this.btnMenuPlay.addEventListener('click', () => {
        FogForest.audio.playUiClick();
        const nextId = FogForest.state.getNextPlayableLevel();
        this.launchLevel(nextId);
      });

      document.getElementById('btn-menu-levels').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('levels');
      });

      document.getElementById('btn-menu-intro').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('intro');
      });

      document.getElementById('btn-menu-help').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.openHelp('menu', false);
      });

      this.btnMenuAudio.addEventListener('click', () => this.toggleAudio());

      document.getElementById('btn-menu-reset').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this._openOverlay('confirm');
      });

      // Intro Screen
      document.getElementById('btn-intro-start').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(FogForest.state.getNextPlayableLevel());
      });

      // Help Screen
      const closeHelp = () => {
        FogForest.audio.playUiClick();
        if (this.helpReturnScreen === 'game') {
          this.showScreen('game', { keepEngineRunning: true });
          if (this.helpReopenPause) {
            this._openOverlay('pause');
          }
        } else {
          this.showScreen(this.helpReturnScreen);
        }
      };
      document.getElementById('btn-help-back').addEventListener('click', closeHelp);
      document.getElementById('btn-help-close').addEventListener('click', closeHelp);

      // HUD Buttons
      this.btnHudFlare.addEventListener('click', () => {
        this.engine.triggerFlare();
        this.canvas.focus({ preventScroll: true });
      });
      this.btnHudAudio.addEventListener('click', () => {
        this.toggleAudio();
        this.canvas.focus({ preventScroll: true });
      });
      document.getElementById('btn-hud-help').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.engine.pause();
        this.openHelp('game', true);
      });
      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(this.currentLevelId);
      });
      document.getElementById('btn-hud-pause').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.pauseGame();
      });

      // Pause Overlay
      document.getElementById('btn-pause-resume').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.resumeGame();
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(this.currentLevelId);
      });
      document.getElementById('btn-pause-help').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this._hideAllOverlays();
        this.openHelp('game', true);
      });
      document.getElementById('btn-pause-levels').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('levels');
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('menu');
      });

      // Level Complete Overlay
      this.btnCompleteNext.addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this._hideAllOverlays();
        if (this.currentLevelId < 3 && FogForest.state.isLevelUnlocked(this.currentLevelId + 1)) {
          this.launchLevel(this.currentLevelId + 1);
        } else {
          this.showScreen('victory');
        }
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(this.currentLevelId);
      });
      document.getElementById('btn-complete-levels').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('levels');
      });
      document.getElementById('btn-complete-menu').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('menu');
      });

      // Game Over Overlay
      document.getElementById('btn-gameover-retry').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(this.currentLevelId);
      });
      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('levels');
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('menu');
      });

      // Final Victory Screen
      document.getElementById('btn-victory-replay').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.launchLevel(1);
      });
      document.getElementById('btn-victory-levels').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('levels');
      });
      document.getElementById('btn-victory-menu').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this.showScreen('menu');
      });

      // Reset Confirmation Overlay
      document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        this._hideAllOverlays();
      });
      document.getElementById('btn-confirm-yes').addEventListener('click', () => {
        FogForest.audio.playUiClick();
        FogForest.state.resetAll();
        this._hideAllOverlays();
        this.refreshMenu();
        this.renderLevelCards();
        this._announce('All saved progress has been reset.');
      });

      // Global Keyboard Controls
      global.addEventListener('keydown', (e) => this._handleKeyDown(e));
      global.addEventListener('keyup', (e) => this.engine.setKey(e.code, false));
      global.addEventListener('blur', () => {
        this.engine.keys.clear();
        this.engine.setTouchDirection(0, 0);
      });

      // Touch D-Pad & Flare Controls
      this._bindTouchControls();
    }

    _bindTouchControls() {
      const dirMap = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      };

      const dpadButtons = document.querySelectorAll('.dpad__btn');
      dpadButtons.forEach((btn) => {
        const dir = dirMap[btn.dataset.dir];
        const press = (ev) => {
          ev.preventDefault();
          btn.classList.add('is-pressed');
          this.engine.setTouchDirection(dir.x, dir.y);
        };
        const release = (ev) => {
          ev.preventDefault();
          btn.classList.remove('is-pressed');
          this.engine.setTouchDirection(0, 0);
        };

        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);
      });

      const touchFlare = document.getElementById('btn-touch-flare');
      touchFlare.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        this.engine.triggerFlare();
      });
    }

    _handleKeyDown(e) {
      if (e.code === 'KeyM') {
        this.toggleAudio();
        return;
      }

      if (this.activeScreen !== 'game') return;

      const movementKeys = [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'
      ];
      if (movementKeys.includes(e.code)) {
        e.preventDefault();
      }

      if (!this.overlays.confirm.hidden || !this.overlays.complete.hidden || !this.overlays.gameover.hidden) {
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.engine.status === 'running') {
          this.pauseGame();
        } else if (this.engine.status === 'paused' && !this.overlays.pause.hidden) {
          this.resumeGame();
        }
        return;
      }

      if (e.code === 'KeyR' && !e.repeat) {
        this.launchLevel(this.currentLevelId);
        return;
      }

      if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
        this.engine.triggerFlare();
        return;
      }

      this.engine.setKey(e.code, true);
    }

    init() {
      const muted = FogForest.state.isMuted();
      FogForest.audio.setMuted(muted);
      this._syncAudioButtons();
      this.showScreen('menu');
    }

    toggleAudio() {
      const next = !FogForest.audio.isMuted();
      FogForest.audio.setMuted(next);
      FogForest.state.setMuted(next);
      this._syncAudioButtons();
      if (!next) FogForest.audio.playUiClick();
    }

    _syncAudioButtons() {
      const muted = FogForest.audio.isMuted();
      this.menuAudioIcon.textContent = muted ? '🔇' : '🔊';
      this.menuAudioLabel.textContent = muted ? 'Audio: Off' : 'Audio: On';
      this.btnMenuAudio.setAttribute('aria-pressed', String(muted));
      this.btnHudAudio.textContent = muted ? '🔇' : '🔊';
    }

    showScreen(name, options = {}) {
      if (name !== 'game' || !options.keepEngineRunning) {
        if (name !== 'game') {
          this.engine.stop();
        }
        this._hideAllOverlays();
      }

      Object.entries(this.screens).forEach(([key, el]) => {
        const active = key === name;
        el.hidden = !active;
        el.classList.toggle('screen--active', active);
      });

      this.activeScreen = name;

      if (name === 'menu') this.refreshMenu();
      if (name === 'levels') this.renderLevelCards();
      if (name === 'victory') this.renderVictoryScreen();
    }

    openHelp(returnScreen, reopenPause) {
      this.helpReturnScreen = returnScreen;
      this.helpReopenPause = Boolean(reopenPause);
      this.showScreen('help', { keepEngineRunning: returnScreen === 'game' });
    }

    refreshMenu() {
      const summary = FogForest.state.getSummary();
      this.menuStatCleared.textContent = `${summary.cleared} / 3`;
      this.menuStatStars.textContent = `${summary.totalStars} / 9`;
      this.menuStatScore.textContent = summary.totalBestScore.toLocaleString();

      const nextLvl = FogForest.state.getNextPlayableLevel();
      if (summary.cleared === 0) {
        this.btnMenuPlayLabel.textContent = 'Begin Stage 1';
      } else if (summary.cleared < 3) {
        this.btnMenuPlayLabel.textContent = `Continue — Stage ${nextLvl}`;
      } else {
        this.btnMenuPlayLabel.textContent = 'Replay Stage 3';
      }
    }

    renderLevelCards() {
      const summary = FogForest.state.getSummary();
      this.levelsOverallProgress.textContent = `${summary.cleared} / 3 Cleared`;
      this.levelsGrid.innerHTML = '';

      FogForest.LEVELS.forEach((lvl) => {
        const unlocked = FogForest.state.isLevelUnlocked(lvl.id);
        const stats = FogForest.state.getLevelStats(lvl.id);

        const card = document.createElement('article');
        card.className = `card-surface level-card${unlocked ? '' : ' level-card--locked'}`;
        card.setAttribute('role', 'listitem');

        const starsHtml = [1, 2, 3]
          .map((n) => `<span class="${n <= stats.stars ? '' : 'level-stars__empty'}">★</span>`)
          .join('');

        const tagsHtml = lvl.tags.map((t) => `<span class="mini-tag">${t}</span>`).join('');

        let statusText = 'Locked';
        let statusClass = 'level-card__status';
        if (stats.completed) {
          statusText = `Cleared • Best ${stats.bestScore}`;
          statusClass += ' level-card__status--cleared';
        } else if (unlocked) {
          statusText = 'Unlocked • Ready';
        }

        const btnLabel = !unlocked
          ? `🔒 Complete Stage ${lvl.id - 1} to Unlock`
          : stats.completed
            ? `Replay Stage ${lvl.id}`
            : `Play Stage ${lvl.id}`;

        card.innerHTML = `
          <div class="level-card__top">
            <span class="level-card__num">Stage ${lvl.id}</span>
            <span class="difficulty-badge difficulty-badge--${lvl.difficultyTier}">${lvl.difficultyLabel}</span>
          </div>
          <h3 class="level-card__title">${lvl.name}</h3>
          <p class="level-card__desc">${lvl.description}</p>
          <div class="level-card__tags">${tagsHtml}</div>
          <div class="level-card__stats">
            <div class="level-stars" aria-label="${stats.stars} of 3 stars">${starsHtml}</div>
            <span class="${statusClass}">${statusText}</span>
          </div>
          <button type="button" class="btn ${unlocked ? 'btn--primary' : 'btn--ghost'} btn--full" ${unlocked ? '' : 'disabled'}>
            ${btnLabel}
          </button>
        `;

        const actionBtn = card.querySelector('button');
        if (unlocked) {
          actionBtn.addEventListener('click', () => {
            FogForest.audio.playUiClick();
            this.launchLevel(lvl.id);
          });
        }

        this.levelsGrid.appendChild(card);
      });
    }

    launchLevel(levelId) {
      if (!FogForest.state.isLevelUnlocked(levelId)) {
        this._announce(`Stage ${levelId} is locked. Complete Stage ${levelId - 1} first.`);
        return;
      }

      this.currentLevelId = levelId;
      this._hideAllOverlays();
      this.showScreen('game', { keepEngineRunning: false });
      this.engine.startLevel(levelId);
      this.canvas.focus({ preventScroll: true });
      this._announce(`Started Stage ${levelId}: ${FogForest.getLevelById(levelId).name}`);
    }

    pauseGame() {
      if (this.engine.status !== 'running') return;
      this.engine.pause();
      this._openOverlay('pause');
    }

    resumeGame() {
      if (this.engine.status !== 'paused') return;
      this._hideAllOverlays();
      this.engine.resume();
      this.canvas.focus({ preventScroll: true });
    }

    updateHud(hud) {
      this.hudLevelBadge.textContent = `Stage ${hud.levelId}/3`;
      this.hudLevelName.textContent = hud.levelName;

      const filledHearts = '♥'.repeat(hud.hearts);
      const emptyHearts = '♡'.repeat(Math.max(0, hud.maxHearts - hud.hearts));
      this.hudHearts.textContent = filledHearts + emptyHearts;

      const secs = Math.ceil(hud.timeLeft);
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      this.hudTimer.classList.toggle('hud-timer--urgent', secs <= 15);

      this.hudScore.textContent = hud.score.toLocaleString();

      this.hudFogPhase.textContent = hud.fogPhaseLabel;
      this.hudFogPhase.classList.toggle('visibility-phase--low', hud.visibilityPct < 30 || hud.squallActive);
      this.hudVisibilityPct.textContent = `${hud.visibilityPct}%`;
      this.hudVisibilityFill.style.width = `${Math.max(6, hud.visibilityPct)}%`;

      this.hudLandmarksCount.textContent = `${hud.landmarksDone}/${hud.landmarksTotal}`;

      if (hud.switchesTotal > 0) {
        this.hudObjSwitches.hidden = false;
        this.hudSwitchesCount.textContent = `${hud.switchesDone}/${hud.switchesTotal}`;
      } else {
        this.hudObjSwitches.hidden = true;
      }

      this.hudObjExit.classList.toggle('obj-chip--ready', hud.exitUnlocked);
      this.hudExitStatus.textContent = hud.exitUnlocked
        ? `${hud.exitLabel} Open!`
        : 'Sanctuary Sealed';

      this.hudOilText.textContent = `${hud.oil} / ${hud.maxOil}`;
      if (this.hudOilPips.childElementCount !== hud.maxOil) {
        this.hudOilPips.innerHTML = '';
        for (let i = 0; i < hud.maxOil; i += 1) {
          const pip = document.createElement('span');
          pip.className = 'oil-pip';
          this.hudOilPips.appendChild(pip);
        }
      }
      Array.from(this.hudOilPips.children).forEach((pip, idx) => {
        pip.classList.toggle('oil-pip--filled', idx < hud.oil);
      });

      this.btnHudFlare.disabled = hud.oil <= 0 || hud.flareActive;
    }

    showHint(message) {
      if (!message) {
        this.hudHint.hidden = true;
        return;
      }
      this.hudHintText.textContent = message;
      this.hudHint.hidden = false;
    }

    handleLevelWin(payload) {
      const progression = FogForest.state.recordLevelWin(payload.levelId, payload);

      this.completeTitle.textContent = `Stage ${payload.levelId} Cleared!`;
      this.completeStars.textContent = '★'.repeat(payload.stars) + '☆'.repeat(3 - payload.stars);

      const mins = Math.floor(payload.timeLeft / 60);
      const secs = payload.timeLeft % 60;
      this.completeTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.completeLandmarks.textContent = `${payload.landmarksDone} / ${payload.landmarksTotal}`;
      this.completeHealth.textContent = `${payload.hearts} / ${FogForest.CONSTANTS.MAX_HEARTS}`;
      this.completeScore.textContent = payload.score.toLocaleString();

      if (progression.newlyUnlockedNext) {
        this.completeUnlockBanner.textContent = `Stage ${progression.nextLevelId} Unlocked!`;
        this.completeUnlockBanner.hidden = false;
      } else if (payload.levelId === 3) {
        this.completeUnlockBanner.textContent = 'Final Stage Conquered!';
        this.completeUnlockBanner.hidden = false;
      } else {
        this.completeUnlockBanner.hidden = true;
      }

      this.btnCompleteNext.textContent = payload.levelId < 3 ? 'Next Stage →' : 'Final Victory →';
      this._openOverlay('complete');
      this._announce(`Stage ${payload.levelId} cleared with ${payload.stars} stars!`);
    }

    handleGameOver(payload) {
      this.gameoverReason.textContent = payload.reason;
      this.gameoverLandmarks.textContent = `${payload.landmarksDone} / ${payload.landmarksTotal}`;
      this.gameoverScore.textContent = payload.score.toLocaleString();
      this._openOverlay('gameover');
      this._announce(`Expedition failed: ${payload.reason}`);
    }

    renderVictoryScreen() {
      const summary = FogForest.state.getSummary();
      this.victoryTotalScore.textContent = summary.totalBestScore.toLocaleString();
      this.victoryTotalStars.textContent = `${summary.totalStars} / 9`;

      let rank = 'Trail Walker';
      if (summary.totalStars >= 8) rank = 'Master Pathfinder';
      else if (summary.totalStars >= 6) rank = 'Lantern Warden';
      this.victoryRank.textContent = rank;

      this.victoryLevelsList.innerHTML = '';
      FogForest.LEVELS.forEach((lvl) => {
        const stats = FogForest.state.getLevelStats(lvl.id);
        const chip = document.createElement('div');
        chip.className = 'victory-level-chip';
        chip.innerHTML = `
          <div class="victory-level-chip__title">Stage ${lvl.id}: ${lvl.name}</div>
          <div class="victory-level-chip__meta">${'★'.repeat(stats.stars)}${'☆'.repeat(3 - stats.stars)} • Score ${stats.bestScore.toLocaleString()}</div>
        `;
        this.victoryLevelsList.appendChild(chip);
      });
    }

    _openOverlay(name) {
      this._hideAllOverlays();
      const el = this.overlays[name];
      if (!el) return;
      el.hidden = false;
      const firstBtn = el.querySelector('button:not(:disabled)');
      if (firstBtn) firstBtn.focus();
    }

    _hideAllOverlays() {
      Object.values(this.overlays).forEach((el) => {
        el.hidden = true;
      });
    }

    _announce(text) {
      if (this.announcer) {
        this.announcer.textContent = text;
      }
    }
  }

  FogForest.GameUI = GameUI;
})(window);
