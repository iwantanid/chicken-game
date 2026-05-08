import { ACTION_RULES, TIME_RULES } from "../data/rules.js";
import { TEXT } from "../data/text.js";
import { canEvolve } from "./evolutionSystem.js";
import { canHatch } from "./hatchSystem.js";

const STAT_ACTIONS = [
  { stat: "hunger", actionKey: "feed", label: "먹이" },
  { stat: "energy", actionKey: "sleep", label: "재우기" },
  { stat: "cleanliness", actionKey: "wash", label: "씻기" },
  { stat: "happiness", actionKey: "play", label: "놀기" }
];

export function getRecommendedCollectionTarget(collection, content, preferredEggId = null) {
  const discovered = new Set(collection?.discoveredAdults ?? []);
  const adults = content.getAdults();
  const preferredEgg = preferredEggId ? content.getEggById(preferredEggId) : null;

  const target = findUndiscoveredInSameEgg(adults, discovered, preferredEgg) ??
    adults.find((adult) => !discovered.has(adult.id));

  if (!target) {
    return { completed: true, text: "MVP 도감을 모두 채웠어! 다음 업데이트를 기대해 줘." };
  }

  const child = content.getChildById(target.childId);
  const egg = child ? content.getEggById(child.eggId) : null;
  return {
    completed: false,
    adultId: target.id,
    childId: target.childId,
    eggId: egg?.id ?? preferredEggId,
    text: `다음에는 ${egg?.name ?? "같은 알"}에서 아직 못 만난 친구를 찾아보자. ${target.hint}`
  };
}

export function getNextRecommendedAction(run) {
  if (!run) return { actionKey: null, label: "알 고르기", reason: "마음에 드는 알을 먼저 골라 보자." };

  const lowStat = STAT_ACTIONS
    .filter(({ stat }) => (run.stats?.[stat] ?? 100) < 45)
    .sort((left, right) => (run.stats[left.stat] ?? 100) - (run.stats[right.stat] ?? 100))[0];
  if (lowStat) {
    return {
      actionKey: lowStat.actionKey,
      label: ACTION_RULES[lowStat.actionKey].label,
      reason: getLowStatReason(lowStat.stat)
    };
  }

  const recent = run.history?.recentActions ?? [];
  const missing = ["feed", "play", "wash", "sleep"].find((actionKey) => !recent.slice(-4).includes(actionKey));
  const actionKey = missing ?? "play";
  return {
    actionKey,
    label: ACTION_RULES[actionKey].label,
    reason: "여러 돌봄을 골고루 해보면 새로운 모습에 가까워져."
  };
}

export function getCareGoalText(run) {
  if (!run) return "알을 고르면 작은 친구와 만날 수 있어.";
  const totalActionCount = run.history?.totalActionCount ?? 0;

  if (run.stage === "egg") {
    const remainingActions = Math.max(0, TIME_RULES.hatchActionCount - totalActionCount);
    if (remainingActions === 0) return "알이 곧 반응할 것 같아. 부화 결과를 확인해 보자!";
    return `알을 깨우는 중이야. 돌봄을 ${remainingActions}번 더 하면 부화에 가까워져.`;
  }

  const growth = run.stats?.growth ?? 0;
  const remainingGrowth = Math.max(0, TIME_RULES.evolveGrowth - growth);
  if (remainingGrowth === 0) return "새로운 모습이 준비됐어. 진화 결과를 확인해 보자!";
  return `성장 빛을 모으는 중이야. 성장 ${remainingGrowth}점을 더 모으면 변화가 가까워져.`;
}

export function getTutorialHint(run, collection = {}) {
  if (!run) {
    return {
      title: "알 고르기",
      text: "마음에 드는 알을 골라 보자. 어떤 친구가 나올지는 돌봄 기억에 따라 달라져.",
      actionKey: null
    };
  }

  const totalActionCount = run.history?.totalActionCount ?? 0;
  if (canHatch(run)) {
    return {
      title: "부화 직전",
      text: TEXT.hatchAnticipation[1],
      actionKey: null
    };
  }
  if (canEvolve(run)) {
    return {
      title: "진화 직전",
      text: TEXT.evolveAnticipation[1],
      actionKey: null
    };
  }
  if (run.stage === "egg" && totalActionCount === 0) {
    return {
      title: "처음 돌보기",
      text: "먹이, 놀기, 씻기, 재우기를 하나씩 눌러 보자.",
      actionKey: "feed"
    };
  }
  if (run.stage === "egg" && totalActionCount <= 2) {
    const next = getNextRecommendedAction(run);
    return {
      title: "알 깨우기",
      text: `${next.label}도 해보자. 돌봄을 몇 번 더 하면 알이 반응해.`,
      actionKey: next.actionKey
    };
  }
  if (run.stage === "child" && totalActionCount <= TIME_RULES.hatchActionCount) {
    return {
      title: "새 친구 돌보기",
      text: "이제 성장 빛을 모을 차례야. 여러 돌봄을 골고루 해보자.",
      actionKey: getNextRecommendedAction(run).actionKey
    };
  }
  if (run.stage === "child" && (run.stats?.growth ?? 0) < 40) {
    const next = getNextRecommendedAction(run);
    return {
      title: "성장 빛 모으기",
      text: `${next.label}부터 해보자. 돌봄을 하면 성장 빛이 조금씩 모여.`,
      actionKey: next.actionKey
    };
  }

  const recommendation = getNextRecommendedAction(run);
  const completedRuns = collection?.completedRuns ?? 0;
  return {
    title: completedRuns > 0 ? "다음 발견 준비" : "골고루 돌보기",
    text: `${recommendation.reason} 지금은 ${recommendation.label}가 좋아 보여.`,
    actionKey: recommendation.actionKey
  };
}

export function getResultFollowupHint(collection, content, preferredEggId = null) {
  const target = getRecommendedCollectionTarget(collection, content, preferredEggId);
  if (target.completed) return target;
  return {
    ...target,
    title: "다음 도감 목표",
    text: target.text
  };
}

function findUndiscoveredInSameEgg(adults, discovered, preferredEgg) {
  if (!preferredEgg) return null;
  return adults.find((adult) => adult.theme === preferredEgg.theme && !discovered.has(adult.id)) ?? null;
}

function getLowStatReason(stat) {
  const reasons = {
    hunger: "배가 비어 보여. 먼저 먹이를 챙겨 주자.",
    energy: "조금 졸려 보여. 포근하게 쉬게 해주자.",
    cleanliness: "몸이 답답해 보여. 깨끗하게 씻겨 주자.",
    happiness: "심심해 보여. 같이 놀아 주면 좋아할 거야."
  };
  return reasons[stat] ?? "지금 필요한 돌봄을 먼저 해보자.";
}
