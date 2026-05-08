import { ACTION_KEYS, INITIAL_STATS } from "../data/rules.js";
import { clampStat } from "../systems/gameState.js";

export const SAVE_VERSION = 1;

const RUN_STAGES = ["egg", "child"];
const TRAIT_KEYS = ["care", "play", "rhythm", "wisdom", "sleep", "clean", "gourmet", "rare"];

export function createEmptySave(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    settings: { soundEnabled: false, reducedMotion: false },
    currentRun: null,
    collection: createEmptyCollection(),
    meta: { createdAt: now, updatedAt: now }
  };
}

export function createEmptyCollection() {
  return {
    discoveredEggs: [],
    discoveredChildren: [],
    discoveredAdults: [],
    completedRuns: 0,
    lastAdultId: null
  };
}

export function isValidSave(value) {
  return Boolean(value && typeof value === "object" && "collection" in value);
}

export function normalizeSave(value, now = Date.now()) {
  const fallback = createEmptySave(now);
  if (!value || typeof value !== "object") return fallback;

  return {
    version: SAVE_VERSION,
    settings: normalizeSettings(value.settings, fallback.settings),
    currentRun: normalizeRun(value.currentRun, now),
    collection: normalizeCollection(value.collection),
    meta: normalizeMeta(value.meta, now)
  };
}

export function normalizeCollection(collection) {
  const fallback = createEmptyCollection();
  if (!collection || typeof collection !== "object") return fallback;

  return {
    discoveredEggs: uniqueStrings(collection.discoveredEggs),
    discoveredChildren: uniqueStrings(collection.discoveredChildren),
    discoveredAdults: uniqueStrings(collection.discoveredAdults),
    completedRuns: toNonNegativeInt(collection.completedRuns),
    lastAdultId: typeof collection.lastAdultId === "string" ? collection.lastAdultId : null
  };
}

function normalizeRun(run, now) {
  if (!run || typeof run !== "object") return null;
  if (!RUN_STAGES.includes(run.stage)) return null;
  if (typeof run.eggId !== "string" || run.eggId.length === 0) return null;

  const startedAt = normalizeTimestamp(run.startedAt, now);
  const stageStartedAt = normalizeTimestamp(run.stageStartedAt, startedAt);
  const lastUpdatedAt = normalizeTimestamp(run.lastUpdatedAt, stageStartedAt);
  const history = normalizeHistory(run.history);

  return {
    runId: typeof run.runId === "string" && run.runId ? run.runId : `run_recovered_${startedAt}`,
    eggId: run.eggId,
    creatureId: typeof run.creatureId === "string" && run.creatureId ? run.creatureId : run.eggId,
    stage: run.stage,
    startedAt,
    stageStartedAt,
    lastUpdatedAt: Math.min(lastUpdatedAt, now),
    stats: normalizeStats(run.stats),
    history,
    cooldowns: normalizeCooldowns(run.cooldowns),
    fun: normalizeFun(run.fun, history),
    minigames: normalizeMinigames(run.minigames)
  };
}

function normalizeSettings(settings, fallback) {
  if (!settings || typeof settings !== "object") return fallback;
  return {
    soundEnabled: Boolean(settings.soundEnabled),
    reducedMotion: Boolean(settings.reducedMotion)
  };
}

function normalizeMeta(meta, now) {
  if (!meta || typeof meta !== "object") return { createdAt: now, updatedAt: now };
  return {
    createdAt: normalizeTimestamp(meta.createdAt, now),
    updatedAt: normalizeTimestamp(meta.updatedAt, now)
  };
}

function normalizeStats(stats) {
  const source = stats && typeof stats === "object" ? stats : {};
  return Object.fromEntries(
    Object.entries(INITIAL_STATS).map(([key, fallback]) => [key, clampStat(toFiniteNumber(source[key], fallback))])
  );
}

function normalizeHistory(history) {
  const source = history && typeof history === "object" ? history : {};
  const counts = {
    feedCount: toNonNegativeInt(source.feedCount),
    playCount: toNonNegativeInt(source.playCount),
    washCount: toNonNegativeInt(source.washCount),
    sleepCount: toNonNegativeInt(source.sleepCount)
  };
  const countedTotal = counts.feedCount + counts.playCount + counts.washCount + counts.sleepCount;
  const totalActionCount = Math.max(toNonNegativeInt(source.totalActionCount), countedTotal);
  const recentActions = Array.isArray(source.recentActions)
    ? source.recentActions.filter((actionKey) => ACTION_KEYS.includes(actionKey)).slice(-6)
    : [];
  const lastActionKey = ACTION_KEYS.includes(source.lastActionKey) ? source.lastActionKey : null;

  return {
    ...counts,
    totalActionCount,
    recentActions,
    lastActionKey,
    sameActionStreak: toNonNegativeInt(source.sameActionStreak)
  };
}

function normalizeCooldowns(cooldowns) {
  const source = cooldowns && typeof cooldowns === "object" ? cooldowns : {};
  return Object.fromEntries(ACTION_KEYS.map((key) => [key, toNonNegativeInt(source[key])]));
}

function normalizeFun(fun, history) {
  const source = fun && typeof fun === "object" ? fun : {};
  return {
    currentWish: normalizeWish(source.currentWish, history),
    lastWishActionKey: ACTION_KEYS.includes(source.lastWishActionKey) ? source.lastWishActionKey : null,
    lastRhythmBonusAtActionCount: toNonNegativeInt(source.lastRhythmBonusAtActionCount),
    mood: typeof source.mood === "string" ? source.mood : "normal",
    lastFeedback: typeof source.lastFeedback === "string" ? source.lastFeedback : ""
  };
}

function normalizeWish(wish, history) {
  if (!wish || typeof wish !== "object" || !ACTION_KEYS.includes(wish.actionKey)) return null;
  return {
    id: typeof wish.id === "string" ? wish.id : `wish_${wish.actionKey}_${history.totalActionCount}`,
    actionKey: wish.actionKey,
    text: typeof wish.text === "string" ? wish.text : "",
    createdAtActionCount: toNonNegativeInt(wish.createdAtActionCount),
    completed: Boolean(wish.completed)
  };
}

function normalizeMinigames(minigames) {
  const source = minigames && typeof minigames === "object" ? minigames : {};
  const traits = source.traits && typeof source.traits === "object" ? source.traits : {};
  return {
    playedTotal: toNonNegativeInt(source.playedTotal),
    playedById: normalizeRecordOfInts(source.playedById),
    bestGrades: normalizeRecordOfStrings(source.bestGrades),
    traits: Object.fromEntries(TRAIT_KEYS.map((key) => [key, clampStat(toFiniteNumber(traits[key], 0))])),
    gradePointsTotal: toNonNegativeInt(source.gradePointsTotal),
    gradeCount: toNonNegativeInt(source.gradeCount)
  };
}

function normalizeRecordOfInts(record) {
  if (!record || typeof record !== "object") return {};
  return Object.fromEntries(
    Object.entries(record)
      .filter(([key]) => typeof key === "string")
      .map(([key, value]) => [key, toNonNegativeInt(value)])
  );
}

function normalizeRecordOfStrings(record) {
  if (!record || typeof record !== "object") return {};
  return Object.fromEntries(
    Object.entries(record).filter(([key, value]) => typeof key === "string" && typeof value === "string")
  );
}

function uniqueStrings(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item) => typeof item === "string" && item.length > 0))];
}

function normalizeTimestamp(value, fallback) {
  const number = toFiniteNumber(value, fallback);
  return number >= 0 ? number : fallback;
}

function toNonNegativeInt(value) {
  return Math.max(0, Math.floor(toFiniteNumber(value, 0)));
}

function toFiniteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
