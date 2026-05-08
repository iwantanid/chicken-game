import test from "node:test";
import assert from "node:assert/strict";
import {
  applyProgressEvent,
  createDefaultProgressState,
  deriveEvolutionPreview,
  describeEvolutionPreviewResult,
  getPromiseStatus,
  normalizeProgressState,
  startRunState
} from "../../src/game/progression.js";

function createPhaserRun(overrides = {}) {
  return {
    eggId: "egg_leaf",
    stage: "child",
    stats: { hunger: 72, happiness: 68, cleanliness: 70, energy: 74, ...overrides.stats },
    actions: { feed: 0, play: 0, wash: 0, sleep: 0, happiness: 0, cleanliness: 0, ...overrides.actions },
    progress: 0,
    childStyle: "care",
    message: "반가워!",
    evolutionPreview: null,
    ...overrides
  };
}

test("normalizeProgressState upgrades old phaser save data", () => {
  const legacy = normalizeProgressState({
    run: {
      eggId: "egg_leaf",
      stage: "egg",
      stats: { hunger: 60 },
      actions: { feed: 1 }
    },
    collection: ["leaf_care_adult_lovely"]
  }, Date.UTC(2026, 3, 21));

  assert.equal(legacy.collection[0], "leaf_care_adult_lovely");
  assert.ok(Array.isArray(legacy.stickers.owned));
  assert.equal(legacy.dailyPromise.goals.length, 3);
  assert.equal(legacy.run.actions.feed, 1);
  assert.equal(legacy.run.actions.play, 0);
});

test("normalizeProgressState keeps discovered adults from legacy collection objects", () => {
  const legacy = normalizeProgressState({
    collection: {
      discoveredAdults: [
        "leaf_care_adult_lovely",
        "cloud_play_adult_wild",
        "leaf_care_adult_lovely"
      ],
      completedRuns: 2
    }
  }, Date.UTC(2026, 3, 21));

  assert.deepEqual(legacy.collection, [
    "leaf_care_adult_lovely",
    "cloud_play_adult_wild"
  ]);
});

test("normalizeProgressState preserves more than one page of discovered adults", () => {
  const discoveredAdults = Array.from({ length: 13 }, (_, index) => `adult_${index + 1}`);
  const legacy = normalizeProgressState({
    collection: {
      discoveredAdults
    }
  }, Date.UTC(2026, 3, 21));

  assert.equal(legacy.collection.length, 13);
  assert.equal(legacy.collection[12], "adult_13");
});

test("startRunState creates a new run and fresh daily promises", () => {
  const started = startRunState(
    createDefaultProgressState(Date.UTC(2026, 3, 21)),
    "egg_drop",
    (eggId) => ({
      eggId,
      stage: "egg",
      stats: { hunger: 72, happiness: 68, cleanliness: 70, energy: 74 },
      actions: { feed: 0, play: 0, wash: 0, sleep: 0, happiness: 0, cleanliness: 0 },
      progress: 0,
      childStyle: "care",
      message: "시작!"
    }),
    Date.UTC(2026, 3, 21)
  );

  assert.equal(started.run.eggId, "egg_drop");
  assert.equal(started.dailyPromise.goals.length, 3);
  assert.equal(getPromiseStatus(started.dailyPromise).completedCount, 0);
});

test("care and collection progress can complete daily promises and award the promise sticker", () => {
  let state = normalizeProgressState({
    run: createPhaserRun({ stage: "egg" }),
    collection: [],
    dailyPromise: {
      dateKey: "2026-04-21",
      goals: ["feed_once", "minigame_once", "collection_once"],
      completedIds: [],
      rewardClaimed: false,
      progress: {
        actions: { feed: 0, play: 0, wash: 0, sleep: 0 },
        minigamePlays: 0,
        collectionVisits: 0,
        uniqueActions: []
      }
    }
  }, Date.UTC(2026, 3, 21));

  state = applyProgressEvent(state, { type: "care_action", actionKey: "feed" }, Date.UTC(2026, 3, 21)).state;
  state = applyProgressEvent(state, { type: "minigame_complete" }, Date.UTC(2026, 3, 21)).state;
  const finished = applyProgressEvent(state, { type: "collection_open" }, Date.UTC(2026, 3, 21));

  assert.equal(finished.state.dailyPromise.rewardClaimed, true);
  assert.ok(finished.state.stickers.owned.includes("sticker_promise_star"));
  assert.deepEqual(new Set(finished.state.dailyPromise.completedIds), new Set(["feed_once", "minigame_once", "collection_once"]));
});

test("all four care actions unlock the balanced care sticker once", () => {
  let state = normalizeProgressState({
    run: createPhaserRun({
      stage: "child",
      actions: { feed: 1, play: 1, wash: 1, sleep: 1 }
    }),
    collection: []
  }, Date.UTC(2026, 3, 21));

  const result = applyProgressEvent(state, { type: "care_action", actionKey: "sleep" }, Date.UTC(2026, 3, 21));

  assert.ok(result.state.stickers.owned.includes("sticker_balanced_care"));
  assert.equal(result.earnedStickerIds.includes("sticker_balanced_care"), true);
});

test("deriveEvolutionPreview follows dominant play and can compare to final adult", () => {
  const preview = deriveEvolutionPreview(createPhaserRun({
    actions: { feed: 1, play: 4, wash: 1, sleep: 1 }
  }));

  assert.equal(preview.family, "wild");
  assert.match(preview.text, /폴짝/);
  assert.equal(describeEvolutionPreviewResult(preview, "leaf_play_adult_wild"), "예감이 맞았어!");
  assert.equal(describeEvolutionPreviewResult(preview, "leaf_care_adult_lovely"), "생각보다 다른 모습이야!");
});
