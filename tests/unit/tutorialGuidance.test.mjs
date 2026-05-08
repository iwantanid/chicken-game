import test from "node:test";
import assert from "node:assert/strict";
import { createContentRepository } from "../../src/data/contentRepository.js";
import {
  getCareGoalText,
  getNextRecommendedAction,
  getRecommendedCollectionTarget,
  getTutorialHint
} from "../../src/systems/recommendationSystem.js";
import { createChildRun, createRun } from "../helpers/runFactory.mjs";

test("tutorial hint guides egg selection when no run exists", () => {
  const hint = getTutorialHint(null, {});

  assert.equal(hint.title, "알 고르기");
  assert.equal(hint.actionKey, null);
  assert.match(hint.text, /알/);
});

test("tutorial hint guides first care action", () => {
  const run = createRun({ history: { totalActionCount: 0, recentActions: [] } });
  const hint = getTutorialHint(run, {});

  assert.equal(hint.title, "처음 돌보기");
  assert.equal(hint.actionKey, "feed");
  assert.match(hint.text, /먹이/);
});

test("recommended action follows the lowest core stat", () => {
  const hungry = createRun({ stats: { hunger: 20, happiness: 80, cleanliness: 80, energy: 80 } });
  const sleepy = createRun({ stats: { hunger: 80, happiness: 80, cleanliness: 80, energy: 10 } });

  assert.equal(getNextRecommendedAction(hungry).actionKey, "feed");
  assert.match(getNextRecommendedAction(hungry).reason, /먹이/);
  assert.equal(getNextRecommendedAction(sleepy).actionKey, "sleep");
});

test("care goal text explains hatch and evolution progress", () => {
  const egg = createRun({ history: { totalActionCount: 2 } });
  const child = createChildRun({ stats: { growth: 30 } });

  assert.match(getCareGoalText(egg), /4번/);
  assert.match(getCareGoalText(child), /70점/);
});

test("result recommendation text is friendly and non-empty", () => {
  const content = createContentRepository(null);
  const target = getRecommendedCollectionTarget(
    { discoveredAdults: [], completedRuns: 0 },
    content,
    "egg_leaf"
  );

  assert.equal(target.completed, false);
  assert.match(target.text, /다음/);
  assert.match(target.text, /만날 수 있어/);
});
