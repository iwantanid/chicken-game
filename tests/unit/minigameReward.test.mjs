import test from "node:test";
import assert from "node:assert/strict";
import { createChildRun } from "../helpers/runFactory.mjs";
import {
  calculateMinigameGrade,
  getMinigameRewardPreview,
  handleMinigameResult
} from "../../src/systems/minigameRewardSystem.js";

test("minigame grade calculation keeps ratio fallback thresholds", () => {
  assert.equal(calculateMinigameGrade(9, 10), "S");
  assert.equal(calculateMinigameGrade(7, 10), "A");
  assert.equal(calculateMinigameGrade(4, 10), "B");
  assert.equal(calculateMinigameGrade(1, 10), "C");
});

test("minigame grade calculation follows per-game score rules from the plan", () => {
  assert.equal(calculateMinigameGrade(11, 12, "foodCatch"), "S");
  assert.equal(calculateMinigameGrade(8, 12, "foodCatch"), "A");
  assert.equal(calculateMinigameGrade(5, 12, "foodCatch"), "B");
  assert.equal(calculateMinigameGrade(1, 12, "foodCatch"), "C");

  assert.equal(calculateMinigameGrade(7, 8, "cloudJump"), "S");
  assert.equal(calculateMinigameGrade(5, 8, "cloudJump"), "A");
  assert.equal(calculateMinigameGrade(3, 8, "cloudJump"), "B");
  assert.equal(calculateMinigameGrade(0, 8, "cloudJump"), "C");
});

test("minigame result applies stat growth and trait rewards", () => {
  const run = createChildRun({ stats: { cleanliness: 20, affection: 0, growth: 0 } });

  const next = handleMinigameResult(run, "bubbleWash", "A");

  assert.ok(next.stats.cleanliness > run.stats.cleanliness);
  assert.ok(next.stats.affection > run.stats.affection);
  assert.ok(next.stats.growth > run.stats.growth);
  assert.ok(next.minigames.traits.clean > 0);
  assert.equal(next.minigames.playedById.bubbleWash, 1);
  assert.equal(next.minigames.actionMemory.wash, 1);
  assert.equal(next.history.washCount, 1);
  assert.equal(next.history.totalActionCount, 1);
  assert.match(next.fun.lastFeedback, /아주 좋아|완벽해|괜찮아|고마워/);
});

test("fourth same minigame reward is reduced", () => {
  const run = createChildRun({
    stats: { cleanliness: 0, affection: 0, growth: 0 },
    minigames: {
      playedTotal: 3,
      playedById: { bubbleWash: 3 },
      bestGrades: {},
      traits: { care: 0, play: 0, rhythm: 0, wisdom: 0, sleep: 0, clean: 0, gourmet: 0, rare: 0 }
    }
  });

  const next = handleMinigameResult(run, "bubbleWash", "S");

  assert.equal(next.stats.cleanliness, 9);
  assert.equal(next.stats.growth, 5);
});

test("minigame result fills missing save fields for old runs", () => {
  const run = createChildRun({
    stats: { hunger: 50, affection: 0, growth: 0 },
    minigames: undefined
  });

  const next = handleMinigameResult(run, "seedCare", "B");

  assert.equal(next.minigames.playedTotal, 1);
  assert.equal(next.minigames.playedById.seedCare, 1);
  assert.equal(next.minigames.bestGrades.seedCare, "B");
  assert.equal(next.minigames.actionMemory.feed, 1);
  assert.equal(next.minigames.traits.care, 1);
  assert.equal(next.history.feedCount, 1);
  assert.ok(next.stats.affection > run.stats.affection);
});

test("minigame reward preview uses Korean stat labels", () => {
  const preview = getMinigameRewardPreview("foodCatch", "A");

  assert.equal(preview.statLabel, "배부름");
  assert.ok(preview.statAmount > 0);
  assert.ok(preview.affectionAmount > 0);
});
