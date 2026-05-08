export const STAT_KEYS = ["hunger", "happiness", "cleanliness", "energy"];
export const ACTION_KEYS = ["feed", "play", "wash", "sleep"];

export const INITIAL_STATS = {
  hunger: 70,
  happiness: 70,
  cleanliness: 70,
  energy: 70,
  affection: 0,
  curiosity: 0,
  growth: 0
};

export const ACTION_RULES = {
  feed: {
    label: "먹이",
    feedback: "맛있게 먹었어! 배가 든든해졌어.",
    cooldownMs: 5000,
    growth: 12,
    stats: { hunger: 25, affection: 4, energy: -3 }
  },
  play: {
    label: "놀기",
    feedback: "신나게 놀았어! 웃음이 반짝였어.",
    cooldownMs: 8000,
    growth: 14,
    stats: { happiness: 20, curiosity: 8, energy: -10, affection: 3 }
  },
  wash: {
    label: "씻기",
    feedback: "반짝반짝 깨끗해졌어!",
    cooldownMs: 10000,
    growth: 10,
    stats: { cleanliness: 30, happiness: -3, affection: 2 }
  },
  sleep: {
    label: "재우기",
    feedback: "포근하게 쉬고 있어. 에너지가 차오른다.",
    cooldownMs: 20000,
    growth: 8,
    stats: { energy: 35, happiness: 4 }
  }
};

export const TIME_RULES = {
  gameMinutesPerTick: 10,
  hatchGameMinutes: 30,
  hatchActionCount: 6,
  evolveGameMinutes: 120,
  evolveGrowth: 100,
  decayPerGame10Minutes: {
    hunger: -4,
    happiness: -2,
    cleanliness: -3,
    energy: -3
  }
};

export const WISH_RULES = {
  lowStatThreshold: 35,
  replaceAfterSuccessfulActions: 3,
  rewardByStage: {
    egg: { affection: 6 },
    child: { affection: 6, growth: 8 }
  }
};

export const RHYTHM_RULES = {
  requiredUniqueActions: 3,
  rewardByStage: {
    egg: { happiness: 5, affection: 5 },
    child: { happiness: 5, affection: 5, growth: 6 }
  }
};

export const EVOLUTION_RULES = {
  neglectAverageBelow: 40,
  neglectStatBelow: 25,
  neglectLowStatCount: 2,
  neglectTotalActionsBelow: 4,
  balancedAverageAtLeast: 65,
  balancedMinStat: 40,
  balancedMinActions: 8,
  balancedActionSpreadMax: 5
};

export const MINIGAME_REWARD_RULES = {
  S: { stat: 18, affection: 5, growth: 10, trait: 3 },
  A: { stat: 14, affection: 4, growth: 8, trait: 2 },
  B: { stat: 10, affection: 3, growth: 6, trait: 1 },
  C: { stat: 6, affection: 2, growth: 4, trait: 1 }
};
