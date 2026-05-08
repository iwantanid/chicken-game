import { getMinigameById } from "../data/minigames.js";
import { recordMinigameCareEvent } from "./actionSystem.js";
import { addStats, clampStat } from "./gameState.js";
import { resolveMood } from "./moodSystem.js";

const MINIGAME_REWARD_RULES = {
  S: { stat: 18, affection: 5, growth: 10, trait: 3 },
  A: { stat: 14, affection: 4, growth: 8, trait: 2 },
  B: { stat: 10, affection: 3, growth: 6, trait: 1 },
  C: { stat: 6, affection: 2, growth: 4, trait: 1 }
};

const GRADE_LABELS = {
  S: "완벽해! 반짝반짝한 시간이었어.",
  A: "아주 좋아! 즐거운 기억이 생겼어.",
  B: "괜찮아! 함께해서 기분이 좋아졌어.",
  C: "같이 해줘서 고마워."
};

const MINIGAME_SCORE_GRADES = {
  foodCatch: { S: 11, A: 8, B: 5, C: 1 },
  starFollow: { S: 4, A: 3, B: 2, C: 1 },
  bubbleWash: { S: "all", A: 0.75, B: 0.5, C: 1 },
  blanketSet: { S: "all", A: 3, B: 2, C: 1 },
  memoryCards: { S: "all", A: 3, B: 2, C: 1 },
  cloudJump: { S: 7, A: 5, B: 3, C: 1 },
  seedCare: { S: 3, A: 2, B: 1, C: 0 },
  clueFind: { S: "all", A: 4, B: 2, C: 1 }
};

const DEFAULT_TRAITS = {
  care: 0,
  play: 0,
  rhythm: 0,
  wisdom: 0,
  sleep: 0,
  clean: 0,
  gourmet: 0,
  rare: 0
};

const DEFAULT_ACTION_MEMORY = {
  feed: 0,
  play: 0,
  wash: 0,
  sleep: 0,
  explore: 0
};

export function calculateMinigameGrade(score, maxScore, minigameId) {
  const safeScore = Math.max(0, Number(score ?? 0));
  const safeMaxScore = Math.max(1, Number(maxScore ?? 1));
  const thresholds = minigameId ? MINIGAME_SCORE_GRADES[minigameId] : null;

  if (thresholds) {
    if (meetsThreshold(safeScore, safeMaxScore, thresholds.S)) return "S";
    if (meetsThreshold(safeScore, safeMaxScore, thresholds.A)) return "A";
    if (meetsThreshold(safeScore, safeMaxScore, thresholds.B)) return "B";
    return "C";
  }

  const ratio = safeScore / safeMaxScore;
  if (ratio >= 0.9) return "S";
  if (ratio >= 0.7) return "A";
  if (ratio >= 0.4) return "B";
  return "C";
}

export function getMinigameRewardPreview(minigameId, grade) {
  const minigame = getMinigameById(minigameId);
  const reward = MINIGAME_REWARD_RULES[grade] ?? MINIGAME_REWARD_RULES.C;
  if (!minigame) {
    return { statLabel: "상태", statAmount: 0, affectionAmount: 0, growthAmount: 0 };
  }
  return {
    statLabel: minigame.primaryStatLabel ?? "상태",
    statAmount: reward.stat,
    affectionAmount: reward.affection,
    growthAmount: reward.growth
  };
}

export function getMinigameGradeLabel(grade) {
  return GRADE_LABELS[grade] ?? GRADE_LABELS.C;
}

export function handleMinigameResult(run, minigameId, grade, now = Date.now()) {
  const minigame = getMinigameById(minigameId);
  const reward = MINIGAME_REWARD_RULES[grade] ?? MINIGAME_REWARD_RULES.C;
  if (!run || !minigame) return run;

  const minigames = normalizeMinigames(run.minigames);
  const playedCount = minigames.playedById[minigameId] ?? 0;
  const rewardMultiplier = playedCount >= 3 ? 0.5 : 1;
  const traitReward = playedCount < 5 ? reward.trait : 0;
  const sourceAction = minigame.sourceAction ?? "explore";
  const careRun = recordMinigameCareEvent(run, minigame, now);

  const statReward = {
    [minigame.primaryStat]: Math.round(reward.stat * rewardMultiplier),
    affection: Math.round(reward.affection * rewardMultiplier)
  };
  const nextStats = addStats(careRun.stats, statReward);

  if (careRun.stage === "child") {
    nextStats.growth = clampStat(nextStats.growth + Math.round(reward.growth * rewardMultiplier));
  }

  const nextRun = {
    ...careRun,
    lastUpdatedAt: now,
    stats: nextStats,
    minigames: {
      ...minigames,
      playedTotal: minigames.playedTotal + 1,
      playedById: {
        ...minigames.playedById,
        [minigameId]: playedCount + 1
      },
      bestGrades: {
        ...minigames.bestGrades,
        [minigameId]: pickBestGrade(minigames.bestGrades[minigameId], grade)
      },
      actionMemory: {
        ...minigames.actionMemory,
        [sourceAction]: (minigames.actionMemory[sourceAction] ?? 0) + 1
      },
      traits: {
        ...minigames.traits,
        [minigame.trait]: clampStat((minigames.traits[minigame.trait] ?? 0) + traitReward)
      }
    },
    fun: {
      ...careRun.fun,
      lastFeedback: `${minigame.name}: ${getMinigameGradeLabel(grade)}`
    }
  };

  return {
    ...nextRun,
    fun: {
      ...nextRun.fun,
      mood: resolveMood(nextRun)
    }
  };
}

function normalizeMinigames(minigames = {}) {
  return {
    playedTotal: minigames.playedTotal ?? 0,
    playedById: minigames.playedById ?? {},
    bestGrades: minigames.bestGrades ?? {},
    actionMemory: {
      ...DEFAULT_ACTION_MEMORY,
      ...(minigames.actionMemory ?? {})
    },
    traits: {
      ...DEFAULT_TRAITS,
      ...(minigames.traits ?? {})
    }
  };
}

function pickBestGrade(current, next) {
  const rank = { S: 4, A: 3, B: 2, C: 1 };
  if (!current) return next;
  return rank[next] > rank[current] ? next : current;
}

function meetsThreshold(score, maxScore, threshold) {
  if (threshold === "all") return score >= maxScore;
  if (typeof threshold === "number" && threshold > 0 && threshold < 1) {
    return score >= Math.ceil(maxScore * threshold);
  }
  return score >= Number(threshold ?? 0);
}
