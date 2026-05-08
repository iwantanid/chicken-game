import test from "node:test";
import assert from "node:assert/strict";
import { createRun, performActionsWithCooldown } from "../helpers/runFactory.mjs";
import { performAction } from "../../src/systems/actionSystem.js";
import { generateWish } from "../../src/systems/wishSystem.js";
import { resolveMood } from "../../src/systems/moodSystem.js";

test("wish prioritizes low hunger", () => {
  const run = createRun({ stats: { hunger: 20 } });
  const wish = generateWish(run);

  assert.equal(wish.actionKey, "feed");
});

test("different three successful actions trigger rhythm bonus feedback", () => {
  const run = createRun();
  const result = performActionsWithCooldown(performAction, run, ["feed", "play", "wash"]);

  assert.match(result.run.fun.lastFeedback, /리듬|돌봄|박자/);
  assert.ok(result.run.stats.affection > run.stats.affection);
});

test("mood priority follows game plan", () => {
  assert.equal(resolveMood(createRun({ stats: { hunger: 20, energy: 20, cleanliness: 20, happiness: 20 } })), "hungry");
  assert.equal(resolveMood(createRun({ stats: { hunger: 60, energy: 20, cleanliness: 20, happiness: 20 } })), "sleepy");
  assert.equal(resolveMood(createRun({ stats: { hunger: 60, energy: 60, cleanliness: 20, happiness: 20 } })), "messy");
  assert.equal(resolveMood(createRun({ stats: { hunger: 60, energy: 60, cleanliness: 60, happiness: 20 } })), "lonely");
  assert.equal(resolveMood(createRun({ stats: { hunger: 70, energy: 70, cleanliness: 70, happiness: 70 } })), "happy");
});
