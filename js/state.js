/**
 * Fog Forest (G0237) — Persistent Game State & Progression Manager
 */
(function (global) {
  'use strict';

  const FogForest = (global.FogForest = global.FogForest || {});

  function createDefaultSave() {
    return {
      unlockedLevel: 1,
      muted: false,
      levels: {
        1: { completed: false, bestScore: 0, bestTimeLeft: 0, stars: 0 },
        2: { completed: false, bestScore: 0, bestTimeLeft: 0, stars: 0 },
        3: { completed: false, bestScore: 0, bestTimeLeft: 0, stars: 0 }
      }
    };
  }

  class ProgressionManager {
    constructor() {
      this.memoryFallback = createDefaultSave();
      this.data = this._load();
    }

    _load() {
      try {
        const raw = global.localStorage.getItem(FogForest.CONSTANTS.STORAGE_KEY);
        if (!raw) return createDefaultSave();
        const parsed = JSON.parse(raw);
        const base = createDefaultSave();
        base.unlockedLevel = Math.min(3, Math.max(1, Number(parsed.unlockedLevel) || 1));
        base.muted = Boolean(parsed.muted);
        [1, 2, 3].forEach((id) => {
          const savedLvl = parsed.levels && parsed.levels[id];
          if (savedLvl) {
            base.levels[id] = {
              completed: Boolean(savedLvl.completed),
              bestScore: Math.max(0, Number(savedLvl.bestScore) || 0),
              bestTimeLeft: Math.max(0, Number(savedLvl.bestTimeLeft) || 0),
              stars: Math.min(3, Math.max(0, Number(savedLvl.stars) || 0))
            };
          }
        });
        return base;
      } catch (_err) {
        return createDefaultSave();
      }
    }

    _save() {
      try {
        global.localStorage.setItem(
          FogForest.CONSTANTS.STORAGE_KEY,
          JSON.stringify(this.data)
        );
      } catch (_err) {
        this.memoryFallback = JSON.parse(JSON.stringify(this.data));
      }
    }

    isLevelUnlocked(levelId) {
      return levelId >= 1 && levelId <= this.data.unlockedLevel;
    }

    getLevelStats(levelId) {
      return this.data.levels[levelId] || { completed: false, bestScore: 0, bestTimeLeft: 0, stars: 0 };
    }

    getNextPlayableLevel() {
      for (let id = 1; id <= 3; id += 1) {
        if (this.isLevelUnlocked(id) && !this.data.levels[id].completed) {
          return id;
        }
      }
      return this.data.unlockedLevel;
    }

    recordLevelWin(levelId, { score, timeLeft, stars }) {
      const prev = this.getLevelStats(levelId);
      const newlyUnlocked = levelId < 3 && this.data.unlockedLevel <= levelId;

      this.data.levels[levelId] = {
        completed: true,
        bestScore: Math.max(prev.bestScore, score),
        bestTimeLeft: Math.max(prev.bestTimeLeft, timeLeft),
        stars: Math.max(prev.stars, stars)
      };

      if (newlyUnlocked) {
        this.data.unlockedLevel = levelId + 1;
      }

      this._save();
      return {
        newlyUnlockedNext: newlyUnlocked,
        nextLevelId: newlyUnlocked ? levelId + 1 : null,
        isCampaignComplete: this.areAllLevelsComplete()
      };
    }

    areAllLevelsComplete() {
      return [1, 2, 3].every((id) => this.data.levels[id].completed);
    }

    getSummary() {
      let cleared = 0;
      let totalStars = 0;
      let totalBestScore = 0;
      [1, 2, 3].forEach((id) => {
        const s = this.data.levels[id];
        if (s.completed) cleared += 1;
        totalStars += s.stars;
        totalBestScore += s.bestScore;
      });
      return { cleared, totalStars, totalBestScore, unlockedLevel: this.data.unlockedLevel };
    }

    setMuted(muted) {
      this.data.muted = Boolean(muted);
      this._save();
    }

    isMuted() {
      return this.data.muted;
    }

    resetAll() {
      this.data = createDefaultSave();
      this._save();
    }
  }

  FogForest.state = new ProgressionManager();
})(window);
