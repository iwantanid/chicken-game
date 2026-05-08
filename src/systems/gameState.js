import { INITIAL_STATS } from "../data/rules.js";

export function createDefaultSave() {
  const now = Date.now();
  return {
    version: 1,
    settings: { soundEnabled: false, reducedMotion: false },
    currentRun: null,
    collection: {
      discoveredEggs: [],
      discoveredChildren: [],
      discoveredAdults: [],
      completedRuns: 0,
      lastAdultId: null
    },
    meta: { createdAt: now, updatedAt: now }
  };
}

export function createGameContext({ assets, content, storage, initialState }) {
  let state = initialState ?? createDefaultSave();
  let router = null;

  function persist(nextState) {
    const saved = storage.save(nextState);
    state = saved ?? nextState;
    return state;
  }

  return {
    assets,
    content,
    storage,
    getState: () => state,
    setRouter(nextRouter) {
      router = nextRouter;
    },
    getRouter: () => router,
    setState(nextState) {
      persist(nextState);
    },
    updateState(updater) {
      state = persist(updater(state));
      return state;
    }
  };
}

export function createNewRun(eggId, now = Date.now()) {
  return {
    runId: `run_${now}`,
    eggId,
    creatureId: eggId,
    stage: "egg",
    startedAt: now,
    stageStartedAt: now,
    lastUpdatedAt: now,
    stats: { ...INITIAL_STATS },
    history: {
      feedCount: 0,
      playCount: 0,
      washCount: 0,
      sleepCount: 0,
      totalActionCount: 0,
      recentActions: [],
      lastActionKey: null,
      sameActionStreak: 0
    },
    cooldowns: { feed: 0, play: 0, wash: 0, sleep: 0 },
    fun: {
      currentWish: null,
      lastWishActionKey: null,
      lastRhythmBonusAtActionCount: 0,
      mood: "normal",
      lastFeedback: "처음 만났어. 먹이, 놀기, 씻기, 재우기를 하나씩 해보자."
    },
    minigames: {
      playedTotal: 0,
      playedById: {},
      bestGrades: {},
      traits: { care: 0, play: 0, rhythm: 0, wisdom: 0, sleep: 0, clean: 0, gourmet: 0, rare: 0 },
      gradePointsTotal: 0,
      gradeCount: 0
    }
  };
}

export function clampStat(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function addStats(stats, changes) {
  const next = { ...stats };
  for (const [key, delta] of Object.entries(changes)) {
    next[key] = clampStat((next[key] ?? 0) + delta);
  }
  return next;
}

export function getTotalActionCount(history) {
  return (history.feedCount ?? 0) + (history.playCount ?? 0) + (history.washCount ?? 0) + (history.sleepCount ?? 0);
}
