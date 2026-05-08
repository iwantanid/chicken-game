const CORE_ACTIONS = ["feed", "play", "wash", "sleep"];

export const STICKER_DEFS = [
  {
    id: "sticker_first_hatch",
    title: "처음 만났어",
    short: "첫 만남",
    detail: "알에서 친구가 처음 나왔어!",
    fill: 0xffd966
  },
  {
    id: "sticker_balanced_care",
    title: "골고루 돌봄",
    short: "골고루",
    detail: "먹이, 놀기, 씻기, 쉬기를 모두 해냈어!",
    fill: 0x8be28b
  },
  {
    id: "sticker_growing_up",
    title: "쑥쑥 성장",
    short: "성장",
    detail: "친구가 멋지게 성장했어!",
    fill: 0xff9f6e
  },
  {
    id: "sticker_new_friend",
    title: "새 친구 발견",
    short: "발견",
    detail: "도감에 새로운 친구가 들어왔어!",
    fill: 0x7bc6ff
  },
  {
    id: "sticker_promise_star",
    title: "오늘 약속 완료",
    short: "약속",
    detail: "오늘의 약속 3가지를 모두 끝냈어!",
    fill: 0xd8a0ff
  }
];

const STICKER_BY_ID = Object.fromEntries(STICKER_DEFS.map((sticker) => [sticker.id, sticker]));

const PROMISE_POOL = [
  {
    id: "feed_once",
    title: "먹이 주기",
    isComplete(progress) {
      return (progress.actions.feed ?? 0) >= 1;
    }
  },
  {
    id: "play_once",
    title: "놀아 주기",
    isComplete(progress) {
      return (progress.actions.play ?? 0) >= 1;
    }
  },
  {
    id: "wash_or_sleep",
    title: "씻기/쉬기",
    isComplete(progress) {
      return (progress.actions.wash ?? 0) >= 1 || (progress.actions.sleep ?? 0) >= 1;
    }
  },
  {
    id: "minigame_once",
    title: "놀이 1판",
    isComplete(progress) {
      return (progress.minigamePlays ?? 0) >= 1;
    }
  },
  {
    id: "collection_once",
    title: "도감 보기",
    isComplete(progress) {
      return (progress.collectionVisits ?? 0) >= 1;
    }
  },
  {
    id: "three_unique_actions",
    title: "다른 행동 3개",
    isComplete(progress) {
      return (progress.uniqueActions ?? []).length >= 3;
    }
  }
];

const PROMISE_BY_ID = Object.fromEntries(PROMISE_POOL.map((goal) => [goal.id, goal]));

function cloneActions(actions = {}) {
  return {
    feed: actions.feed ?? 0,
    play: actions.play ?? 0,
    wash: actions.wash ?? 0,
    sleep: actions.sleep ?? 0,
    happiness: actions.happiness ?? 0,
    cleanliness: actions.cleanliness ?? 0
  };
}

function createPromiseProgress(progress = {}) {
  return {
    actions: cloneActions(progress.actions),
    minigamePlays: progress.minigamePlays ?? 0,
    collectionVisits: progress.collectionVisits ?? 0,
    uniqueActions: Array.isArray(progress.uniqueActions) ? [...new Set(progress.uniqueActions)] : []
  };
}

function normalizeCollectionEntries(collection) {
  if (Array.isArray(collection)) {
    return [...new Set(collection.filter((entry) => typeof entry === "string" && entry.length > 0))];
  }
  if (collection && typeof collection === "object") {
    const discoveredAdults = Array.isArray(collection.discoveredAdults) ? collection.discoveredAdults : [];
    const adultList = Array.isArray(collection.adults) ? collection.adults : [];
    return [...new Set([...discoveredAdults, ...adultList].filter((entry) => typeof entry === "string" && entry.length > 0))];
  }
  return [];
}

export function getDateKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function createDefaultProgressState(now = Date.now()) {
  return {
    run: null,
    collection: [],
    stickers: {
      owned: [],
      newlyEarned: [],
      counts: {}
    },
    dailyPromise: createDailyPromise(now, 0),
    collectionTab: "creatures"
  };
}

export function normalizeRun(run) {
  if (!run || typeof run !== "object") return null;
  return {
    ...run,
    stats: {
      hunger: run.stats?.hunger ?? 72,
      happiness: run.stats?.happiness ?? 68,
      cleanliness: run.stats?.cleanliness ?? 70,
      energy: run.stats?.energy ?? 74
    },
    actions: cloneActions(run.actions),
    progress: run.progress ?? 0,
    childStyle: run.childStyle ?? "care",
    message: run.message ?? "반가워! 오늘도 함께 놀아 보자.",
    evolutionPreview: run.evolutionPreview ?? null
  };
}

export function normalizeProgressState(state, now = Date.now()) {
  const base = createDefaultProgressState(now);
  if (!state || typeof state !== "object") return base;
  return {
    ...base,
    ...state,
    run: normalizeRun(state.run),
    collection: normalizeCollectionEntries(state.collection),
    stickers: {
      owned: Array.isArray(state.stickers?.owned) ? [...new Set(state.stickers.owned)] : [],
      newlyEarned: Array.isArray(state.stickers?.newlyEarned) ? [...new Set(state.stickers.newlyEarned)] : [],
      counts: state.stickers?.counts && typeof state.stickers.counts === "object"
        ? { ...state.stickers.counts }
        : {}
    },
    dailyPromise: normalizeDailyPromise(state.dailyPromise, now),
    collectionTab: state.collectionTab === "stickers" ? "stickers" : "creatures"
  };
}

export function refreshDailyPromise(state, now = Date.now()) {
  const next = normalizeProgressState(state, now);
  if (next.dailyPromise.dateKey !== getDateKey(now)) {
    next.dailyPromise = createDailyPromise(now, next.collection.length + next.stickers.owned.length);
  }
  return next;
}

export function createDailyPromise(now = Date.now(), seed = 0) {
  const start = Math.abs(seed) % PROMISE_POOL.length;
  const goals = [];
  for (let index = 0; goals.length < 3 && index < PROMISE_POOL.length; index += 1) {
    goals.push(PROMISE_POOL[(start + index) % PROMISE_POOL.length].id);
  }
  return {
    dateKey: getDateKey(now),
    goals,
    completedIds: [],
    rewardClaimed: false,
    progress: createPromiseProgress()
  };
}

export function normalizeDailyPromise(promise, now = Date.now()) {
  if (!promise || typeof promise !== "object") return createDailyPromise(now, 0);
  const goals = Array.isArray(promise.goals) && promise.goals.length
    ? promise.goals.filter((goalId) => Boolean(PROMISE_BY_ID[goalId])).slice(0, 3)
    : createDailyPromise(now, 0).goals;
  const next = {
    dateKey: promise.dateKey ?? getDateKey(now),
    goals,
    completedIds: Array.isArray(promise.completedIds) ? [...new Set(promise.completedIds)] : [],
    rewardClaimed: Boolean(promise.rewardClaimed),
    progress: createPromiseProgress(promise.progress)
  };
  return settleDailyPromise(next, false).dailyPromise;
}

export function startRunState(state, eggId, runFactory, now = Date.now()) {
  const next = normalizeProgressState(state, now);
  const seed = next.collection.length + next.stickers.owned.length + next.stickers.newlyEarned.length;
  next.run = normalizeRun(runFactory(eggId));
  next.dailyPromise = createDailyPromise(now, seed);
  next.run.evolutionPreview = deriveEvolutionPreview(next.run);
  return next;
}

export function getStickerDefinition(id) {
  return STICKER_BY_ID[id] ?? null;
}

export function getStickerAlbumSummary(stickers) {
  const owned = Array.isArray(stickers?.owned) ? stickers.owned : [];
  return {
    ownedCount: owned.length,
    total: STICKER_DEFS.length,
    text: owned.length >= STICKER_DEFS.length
      ? "와! 스티커를 모두 모았어!"
      : `${owned.length}장 모았어! 다음 스티커도 찾아보자.`
  };
}

export function getPromiseStatus(promise) {
  const dailyPromise = normalizeDailyPromise(promise);
  const completedCount = dailyPromise.completedIds.length;
  const total = dailyPromise.goals.length;
  const nextGoal = dailyPromise.goals.find((goalId) => !dailyPromise.completedIds.includes(goalId));
  return {
    completedCount,
    total,
    title: `오늘의 약속 ${completedCount}/${total}`,
    nextGoalText: nextGoal ? PROMISE_BY_ID[nextGoal].title : "모두 끝냈어!",
    rewardReady: dailyPromise.rewardClaimed,
    goals: dailyPromise.goals.map((goalId) => ({
      id: goalId,
      title: PROMISE_BY_ID[goalId].title,
      completed: dailyPromise.completedIds.includes(goalId)
    }))
  };
}

export function getPromiseGoalTitle(goalId) {
  return PROMISE_BY_ID[goalId]?.title ?? "";
}

export function applyProgressEvent(state, event, now = Date.now()) {
  const next = normalizeProgressState(state, now);
  const earnedStickerIds = [];
  const unlockedGoalIds = [];

  if (getDateKey(now) !== next.dailyPromise.dateKey) {
    next.dailyPromise = createDailyPromise(now, next.collection.length + next.stickers.owned.length);
  }

  switch (event?.type) {
    case "care_action": {
      const actionKey = event.actionKey;
      if (CORE_ACTIONS.includes(actionKey)) {
        next.dailyPromise.progress.actions[actionKey] = (next.dailyPromise.progress.actions[actionKey] ?? 0) + 1;
        if (!next.dailyPromise.progress.uniqueActions.includes(actionKey)) {
          next.dailyPromise.progress.uniqueActions.push(actionKey);
        }
      }
      break;
    }
    case "minigame_complete":
      next.dailyPromise.progress.minigamePlays += 1;
      break;
    case "collection_open":
      next.dailyPromise.progress.collectionVisits += 1;
      break;
    case "hatch_result":
      earnedStickerIds.push(...unlockSticker(next, "sticker_first_hatch", "hatch"));
      break;
    case "evolve_result":
      earnedStickerIds.push(...unlockSticker(next, "sticker_growing_up", "evolve"));
      if (event.isNewAdult) {
        earnedStickerIds.push(...unlockSticker(next, "sticker_new_friend", "collection"));
      }
      break;
    default:
      break;
  }

  if (next.run && CORE_ACTIONS.every((actionKey) => (next.run.actions?.[actionKey] ?? 0) > 0)) {
    earnedStickerIds.push(...unlockSticker(next, "sticker_balanced_care", "balancedCare"));
  }

  const settled = settleDailyPromise(next.dailyPromise, true, next);
  next.dailyPromise = settled.dailyPromise;
  unlockedGoalIds.push(...settled.unlockedGoalIds);
  earnedStickerIds.push(...settled.earnedStickerIds);

  return {
    state: next,
    unlockedGoalIds: [...new Set(unlockedGoalIds)],
    earnedStickerIds: [...new Set(earnedStickerIds)]
  };
}

function settleDailyPromise(promise, canReward = true, state = null) {
  const dailyPromise = {
    ...promise,
    completedIds: Array.isArray(promise.completedIds) ? [...promise.completedIds] : [],
    progress: createPromiseProgress(promise.progress)
  };
  const unlockedGoalIds = [];
  for (const goalId of dailyPromise.goals) {
    if (!PROMISE_BY_ID[goalId]) continue;
    const completed = PROMISE_BY_ID[goalId].isComplete(dailyPromise.progress);
    if (completed && !dailyPromise.completedIds.includes(goalId)) {
      dailyPromise.completedIds.push(goalId);
      unlockedGoalIds.push(goalId);
    }
  }

  const earnedStickerIds = [];
  if (
    canReward
    && state
    && !dailyPromise.rewardClaimed
    && dailyPromise.goals.length > 0
    && dailyPromise.completedIds.length >= dailyPromise.goals.length
  ) {
    dailyPromise.rewardClaimed = true;
    earnedStickerIds.push(...unlockSticker(state, "sticker_promise_star", "promise"));
  }

  return { dailyPromise, unlockedGoalIds, earnedStickerIds };
}

function unlockSticker(state, stickerId, countKey) {
  if (state.stickers.owned.includes(stickerId)) return [];
  if (!state.stickers.counts[countKey]) state.stickers.counts[countKey] = 0;
  state.stickers.counts[countKey] += 1;
  state.stickers.owned.push(stickerId);
  if (!state.stickers.newlyEarned.includes(stickerId)) {
    state.stickers.newlyEarned.push(stickerId);
  }
  return [stickerId];
}

export function clearNewStickerFlags(state) {
  const next = normalizeProgressState(state);
  next.stickers.newlyEarned = [];
  return next;
}

export function deriveEvolutionPreview(run) {
  const currentRun = normalizeRun(run);
  if (!currentRun || currentRun.stage !== "child") return null;

  const actionCounts = CORE_ACTIONS.map((actionKey) => currentRun.actions[actionKey] ?? 0);
  const totalActions = actionCounts.reduce((sum, value) => sum + value, 0);
  const averageStat = (
    currentRun.stats.hunger
    + currentRun.stats.happiness
    + currentRun.stats.cleanliness
    + currentRun.stats.energy
  ) / 4;
  const uniqueActions = actionCounts.filter((value) => value > 0).length;
  const spread = Math.max(...actionCounts) - Math.min(...actionCounts);

  if (averageStat < 45) {
    return {
      family: "neglect",
      title: "두근두근 성장 예감",
      text: "조금 자유로운 모습이 될지도 몰라."
    };
  }

  if (totalActions >= 4 && uniqueActions === 4 && spread <= 1) {
    return {
      family: "balanced",
      title: "두근두근 성장 예감",
      text: "고르게 자라는 중이야."
    };
  }

  if ((currentRun.actions.play ?? 0) > Math.max(currentRun.actions.feed ?? 0, currentRun.actions.wash ?? 0, currentRun.actions.sleep ?? 0)) {
    return {
      family: "wild",
      title: "두근두근 성장 예감",
      text: "폴짝폴짝한 모습이 가까워져."
    };
  }

  if ((currentRun.actions.sleep ?? 0) >= Math.max(currentRun.actions.feed ?? 0, currentRun.actions.play ?? 0, currentRun.actions.wash ?? 0) && (currentRun.actions.sleep ?? 0) >= 2) {
    return {
      family: "lovely",
      title: "두근두근 성장 예감",
      text: "포근한 친구가 될지도 몰라."
    };
  }

  return {
    family: "lovely",
    title: "두근두근 성장 예감",
    text: "다정한 모습이 가까워지고 있어."
  };
}

export function describeEvolutionPreviewResult(preview, adultId) {
  if (!preview) {
    return "새로운 모습이 나타났어!";
  }
  const actualFamily = typeof adultId === "string" && adultId.includes("_adult_")
    ? adultId.split("_adult_")[1]
    : "";
  return actualFamily === preview.family
    ? "예감이 맞았어!"
    : "생각보다 다른 모습이야!";
}
