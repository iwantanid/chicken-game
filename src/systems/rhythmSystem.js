import { RHYTHM_RULES } from "../data/rules.js";
import { TEXT } from "../data/text.js";
import { addStats } from "./gameState.js";

export function applyRhythmBonus(run) {
  const recent = getRecentSuccessfulActions(run);
  const unique = new Set(recent);
  if (recent.length < RHYTHM_RULES.requiredUniqueActions || unique.size !== RHYTHM_RULES.requiredUniqueActions) return run;
  if (run.fun.lastRhythmBonusAtActionCount === run.history.totalActionCount) return run;

  const reward = RHYTHM_RULES.rewardByStage[run.stage] ?? RHYTHM_RULES.rewardByStage.egg;
  return {
    ...run,
    stats: addStats(run.stats, reward),
    fun: {
      ...run.fun,
      lastRhythmBonusAtActionCount: run.history.totalActionCount,
      lastFeedback: getRhythmMessage(run.history.totalActionCount)
    }
  };
}

export function getRecentSuccessfulActions(run) {
  return (run.history.recentActions ?? []).slice(-RHYTHM_RULES.requiredUniqueActions);
}

function getRhythmMessage(totalActionCount) {
  const messages = TEXT.rhythmMessages ?? [TEXT.rhythm];
  return messages[totalActionCount % messages.length] ?? TEXT.rhythm;
}
