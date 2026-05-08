import { SCREENS } from "../config.js";
import { ACTION_KEYS, ACTION_RULES } from "../data/rules.js";
import { TEXT } from "../data/text.js";
import { addStats, clampStat } from "./gameState.js";
import { applyElapsedTime } from "./timeSystem.js";
import { resolveMood } from "./moodSystem.js";
import { resolveWish } from "./wishSystem.js";
import { applyRhythmBonus } from "./rhythmSystem.js";
import { canHatch } from "./hatchSystem.js";
import { canEvolve } from "./evolutionSystem.js";

export function canPerformAction(run, actionKey, now = Date.now()) {
  const rule = ACTION_RULES[actionKey];
  if (!run || !rule) {
    return { ok: false, reason: "invalid", cooldownRemainingMs: 0 };
  }

  const cooldownUntil = run.cooldowns?.[actionKey] ?? 0;
  if (cooldownUntil > now) {
    return { ok: false, reason: "cooldown", cooldownRemainingMs: cooldownUntil - now };
  }

  return { ok: true, reason: "ready", cooldownRemainingMs: 0 };
}

export function performAction(run, actionKey, now = Date.now()) {
  const elapsedRun = applyElapsedTime(run, now);
  const rule = ACTION_RULES[actionKey];
  if (!elapsedRun || !rule) {
    return { ok: false, run: elapsedRun ?? run, message: TEXT.invalidAction, nextScreen: SCREENS.care };
  }

  const availability = canPerformAction(elapsedRun, actionKey, now);
  if (!availability.ok) {
    return {
      ok: false,
      run: elapsedRun,
      message: availability.reason === "cooldown" ? TEXT.cooldown[0] : TEXT.invalidAction,
      cooldownRemainingMs: availability.cooldownRemainingMs,
      nextScreen: SCREENS.care
    };
  }

  let nextRun = applyActionEffects(elapsedRun, actionKey, now);
  nextRun = resolveWish(nextRun, actionKey, now);
  nextRun = applyRhythmBonus(nextRun);
  nextRun = { ...nextRun, fun: { ...nextRun.fun, mood: resolveMood(nextRun) } };

  const nextScreen = canHatch(nextRun, now)
    ? SCREENS.hatchResult
    : canEvolve(nextRun, now)
      ? SCREENS.evolveResult
      : SCREENS.care;

  return { ok: true, run: nextRun, message: nextRun.fun.lastFeedback, nextScreen };
}

export function applyActionEffects(run, actionKey, now = Date.now()) {
  const rule = ACTION_RULES[actionKey];
  if (!rule) return run;

  const sameActionStreak = run.history.lastActionKey === actionKey ? run.history.sameActionStreak + 1 : 1;
  const multiplier = sameActionStreak >= 4 ? 0.5 : 1;
  const statChanges = Object.fromEntries(
    Object.entries(rule.stats).map(([key, value]) => [key, value > 0 ? Math.round(value * multiplier) : value])
  );
  const nextHistory = {
    ...run.history,
    [`${actionKey}Count`]: (run.history[`${actionKey}Count`] ?? 0) + 1,
    totalActionCount: (run.history.totalActionCount ?? 0) + 1,
    recentActions: [...(run.history.recentActions ?? []), actionKey].slice(-6),
    lastActionKey: actionKey,
    sameActionStreak
  };
  const nextStats = addStats(run.stats, statChanges);

  if (run.stage === "child") {
    nextStats.growth = clampStat(nextStats.growth + Math.round(rule.growth * multiplier));
  }

  return {
    ...run,
    stats: nextStats,
    history: nextHistory,
    cooldowns: {
      ...run.cooldowns,
      [actionKey]: now + rule.cooldownMs
    },
    // MVP policy: a successful direct action is a fresh care moment, so any
    // sub-tick elapsed-time remainder before it is discarded instead of stored.
    lastUpdatedAt: now,
    fun: {
      ...run.fun,
      lastFeedback: rule.feedback
    }
  };
}

/**
 * Records the core-care history part of a completed minigame.
 * Contract for Task4:
 * - Rewards, traits, growth, and minigame counters stay in minigameRewardSystem.
 * - If minigame.sourceAction is feed/play/wash/sleep, this records that source action.
 * - recentActions stores the original source action, not the minigame id.
 * - Hatch/evolution can then see minigames as one successful care event.
 * - Non-core source actions such as explore are intentionally ignored here.
 */
export function recordMinigameCareEvent(run, minigame, now = Date.now()) {
  const actionKey = getCareActionForMinigame(minigame);
  if (!run || !actionKey) return run;

  const history = run.history ?? {};
  const sameActionStreak = history.lastActionKey === actionKey ? toCount(history.sameActionStreak) + 1 : 1;
  return {
    ...run,
    history: {
      ...history,
      [`${actionKey}Count`]: toCount(history[`${actionKey}Count`]) + 1,
      totalActionCount: toCount(history.totalActionCount) + 1,
      recentActions: [...(history.recentActions ?? []), actionKey].slice(-6),
      lastActionKey: actionKey,
      sameActionStreak
    },
    lastUpdatedAt: now
  };
}

export function getCareActionForMinigame(minigame) {
  const sourceAction = typeof minigame === "string" ? minigame : minigame?.sourceAction;
  return ACTION_KEYS.includes(sourceAction) ? sourceAction : null;
}

function toCount(value) {
  return Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
}
