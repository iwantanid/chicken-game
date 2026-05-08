import { STAGES } from "../config.js";
import { EVOLUTION_RULES, STAT_KEYS, TIME_RULES } from "../data/rules.js";
import { getStageGameMinutes } from "./timeSystem.js";

export function canEvolve(run, now = Date.now()) {
  if (!run || run.stage !== STAGES.child) return false;
  return getStageGameMinutes(run, now) >= TIME_RULES.evolveGameMinutes ||
    run.stats.growth >= TIME_RULES.evolveGrowth;
}

export function decideAdult(run, content) {
  if (!run) return null;
  const resultType = decideAdultResultType(run);
  return content.getAdultForResult(run.creatureId, resultType) ??
    content.getAdultsForChild?.(run.creatureId)?.[0] ??
    null;
}

export function decideAdultResultType(run) {
  if (isNeglect(run)) return "neglect";
  if (isBalanced(run)) return "balanced";
  return "signature";
}

export function isNeglect(run) {
  const core = getCoreStats(run);
  const average = averageOf(core);
  const lowCount = core.filter((value) => value < EVOLUTION_RULES.neglectStatBelow).length;
  return average < EVOLUTION_RULES.neglectAverageBelow ||
    lowCount >= EVOLUTION_RULES.neglectLowStatCount ||
    run.history.totalActionCount < EVOLUTION_RULES.neglectTotalActionsBelow;
}

export function isBalanced(run) {
  const core = getCoreStats(run);
  const counts = [run.history.feedCount, run.history.playCount, run.history.washCount, run.history.sleepCount];
  const average = averageOf(core);
  const spread = Math.max(...counts) - Math.min(...counts);
  return average >= EVOLUTION_RULES.balancedAverageAtLeast &&
    core.every((value) => value >= EVOLUTION_RULES.balancedMinStat) &&
    run.history.totalActionCount >= EVOLUTION_RULES.balancedMinActions &&
    spread <= EVOLUTION_RULES.balancedActionSpreadMax;
}

export function getCoreAverage(run) {
  return averageOf(getCoreStats(run));
}

function getCoreStats(run) {
  return STAT_KEYS.map((key) => run.stats[key] ?? 0);
}

function averageOf(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
