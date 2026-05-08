import { CONFIG } from "../config.js";
import { TIME_RULES } from "../data/rules.js";
import { addStats } from "./gameState.js";

export function applyElapsedTime(run, now = Date.now()) {
  if (!run) return run;

  const elapsedMs = Math.max(0, now - run.lastUpdatedAt);
  const maxOfflineMs = CONFIG.maxOfflineRealMinutes * 60000;
  const appliedMs = Math.min(elapsedMs, maxOfflineMs);
  const gameMinutes = realMsToGameMinutes(appliedMs);
  const ticks = Math.floor(gameMinutes / TIME_RULES.gameMinutesPerTick);

  if (ticks <= 0) return run;

  const decay = Object.fromEntries(
    Object.entries(TIME_RULES.decayPerGame10Minutes).map(([key, delta]) => [key, delta * ticks])
  );
  const consumedGameMinutes = ticks * TIME_RULES.gameMinutesPerTick;
  const consumedMs = gameMinutesToRealMs(consumedGameMinutes);
  const wasCapped = elapsedMs > maxOfflineMs;

  return {
    ...run,
    stats: addStats(run.stats, decay),
    // Time-only updates keep the unconsumed sub-tick remainder by advancing only
    // to the last consumed tick. Direct actions reset the timestamp separately.
    lastUpdatedAt: wasCapped ? now : Math.min(now, run.lastUpdatedAt + consumedMs)
  };
}

export function getGameMinutesElapsed(from, to) {
  return realMsToGameMinutes(Math.max(0, to - from));
}

export function getStageGameMinutes(run, now = Date.now()) {
  return getGameMinutesElapsed(run.stageStartedAt, now);
}

export function realMsToGameMinutes(ms) {
  return (ms / 60000) * CONFIG.timeScale;
}

export function gameMinutesToRealMs(gameMinutes) {
  return (gameMinutes / CONFIG.timeScale) * 60000;
}
