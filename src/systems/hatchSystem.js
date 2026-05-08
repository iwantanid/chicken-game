import { STAGES } from "../config.js";
import { TIME_RULES } from "../data/rules.js";
import { getStageGameMinutes } from "./timeSystem.js";

export function canHatch(run, now = Date.now()) {
  if (!run || run.stage !== STAGES.egg) return false;
  return getStageGameMinutes(run, now) >= TIME_RULES.hatchGameMinutes ||
    run.history.totalActionCount >= TIME_RULES.hatchActionCount;
}

export function decideChild(run, content) {
  const scopedCandidates = content.getChildrenForEgg(run.eggId);
  const candidates = scopedCandidates.length > 0
    ? scopedCandidates
    : content.getAllChildrenForEgg?.(run.eggId) ?? [];
  const personality = decideChildPersonality(run);
  return candidates.find((child) => child.personality === personality) ?? candidates[0] ?? null;
}

export function decideChildPersonality(run) {
  const careScore = (run.history.feedCount ?? 0) + (run.history.washCount ?? 0) + (run.history.sleepCount ?? 0);
  const playScore = run.history.playCount ?? 0;
  return playScore > careScore ? "play" : "care";
}

export function hatchRun(run, child, now = Date.now()) {
  if (!run || !child) return run;
  return {
    ...run,
    stage: STAGES.child,
    creatureId: child.id,
    stageStartedAt: now,
    lastUpdatedAt: now,
    fun: {
      ...run.fun,
      mood: "normal",
      lastFeedback: "작은 친구가 모습을 바꿨어!"
    }
  };
}
