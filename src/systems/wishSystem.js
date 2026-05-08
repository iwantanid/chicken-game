import { ACTION_KEYS, WISH_RULES } from "../data/rules.js";
import { TEXT } from "../data/text.js";
import { addStats } from "./gameState.js";

const WISHES = {
  feed: "배가 꼬르륵해. 먹이를 한 번 줄까?",
  play: "몸이 근질근질해. 같이 놀아 볼까?",
  wash: "몸이 조금 답답해. 깨끗하게 씻겨 줄래?",
  sleep: "눈이 스르르 감겨. 포근하게 쉬게 해줄까?"
};

const STAT_WISHES = [
  { stat: "hunger", actionKey: "feed" },
  { stat: "energy", actionKey: "sleep" },
  { stat: "cleanliness", actionKey: "wash" },
  { stat: "happiness", actionKey: "play" }
];

export function generateWish(run, now = Date.now()) {
  const actionKey = pickWishAction(run);
  return {
    id: `wish_${actionKey}_${run.history.totalActionCount}_${now}`,
    actionKey,
    text: WISHES[actionKey],
    createdAtActionCount: run.history.totalActionCount,
    completed: false
  };
}

export function ensureWish(run, now = Date.now()) {
  if (run.fun.currentWish) return run;
  return {
    ...run,
    fun: {
      ...run.fun,
      currentWish: generateWish(run, now)
    }
  };
}

export function resolveWish(run, actionKey, now = Date.now()) {
  const wish = run.fun.currentWish;
  if (!wish) return ensureWish(run, now);

  if (wish.actionKey === actionKey) {
    const reward = WISH_RULES.rewardByStage[run.stage] ?? WISH_RULES.rewardByStage.egg;
    const next = {
      ...run,
      stats: addStats(run.stats, reward),
      fun: {
        ...run.fun,
        currentWish: null,
        lastWishActionKey: actionKey,
        lastFeedback: TEXT.wishComplete[0]
      }
    };
    return ensureWish(next, now);
  }

  if (shouldReplaceWish(run)) {
    return ensureWish({
      ...run,
      fun: { ...run.fun, currentWish: null, lastWishActionKey: wish.actionKey }
    }, now);
  }

  return run;
}

export function shouldReplaceWish(run) {
  const wish = run.fun.currentWish;
  if (!wish) return true;
  return run.history.totalActionCount - wish.createdAtActionCount >= WISH_RULES.replaceAfterSuccessfulActions;
}

function pickWishAction(run) {
  const stats = run.stats;
  const previous = run.fun.lastWishActionKey;
  const urgent = STAT_WISHES
    .filter(({ stat }) => stats[stat] < WISH_RULES.lowStatThreshold)
    .sort((left, right) => stats[left.stat] - stats[right.stat]);

  const urgentDifferent = urgent.find(({ actionKey }) => actionKey !== previous);
  if (urgentDifferent) return urgentDifferent.actionKey;
  if (urgent.length > 0) return urgent[0].actionKey;

  const personalityAction = getPersonalityAction(run);
  if (personalityAction !== previous) return personalityAction;
  return ACTION_KEYS.find((key) => key !== previous) ?? "feed";
}

function getPersonalityAction(run) {
  if (run.stage === "child") {
    if (run.creatureId.includes("_play")) return "play";
    if (run.creatureId.includes("_sleep")) return "sleep";
    if (run.creatureId.includes("_mystery")) return "play";
  }
  return "feed";
}
