import test from "node:test";
import assert from "node:assert/strict";
import { createRun, performActionsWithCooldown } from "../helpers/runFactory.mjs";
import { getCareActionForMinigame, performAction, recordMinigameCareEvent } from "../../src/systems/actionSystem.js";

test("feed action changes stats and records history", () => {
  const run = createRun();
  const result = performAction(run, "feed", Date.now() + 1000);

  assert.equal(result.ok, true);
  assert.equal(result.run.history.feedCount, 1);
  assert.equal(result.run.history.totalActionCount, 1);
  assert.ok(result.run.stats.hunger > run.stats.hunger);
  assert.ok(result.run.stats.affection > run.stats.affection);
  assert.ok(result.run.stats.energy < run.stats.energy);
});

test("cooldown rejects repeated action too soon", () => {
  const run = createRun();
  const now = Date.now() + 1000;
  const first = performAction(run, "feed", now);
  const second = performAction(first.run, "feed", now + 1000);

  assert.equal(first.ok, true);
  assert.equal(second.ok, false);
  assert.equal(second.run.history.feedCount, 1);
});

test("six successful actions make hatch progress possible through history", () => {
  const run = createRun();
  const result = performActionsWithCooldown(performAction, run, ["feed", "play", "wash", "sleep", "feed", "play"]);

  assert.equal(result.run.history.totalActionCount, 6);
  assert.deepEqual(result.run.history.recentActions.slice(-3), ["sleep", "feed", "play"]);
});

test("fourth repeated action receives reduced positive effect", () => {
  const run = createRun({ stats: { hunger: 0 } });
  let current = run;
  let now = Date.now();

  for (const action of ["feed", "feed", "feed"]) {
    now += 25000;
    current = performAction(current, action, now).run;
  }

  const beforeFourth = current.stats.hunger;
  now += 25000;
  const fourth = performAction(current, "feed", now).run;

  assert.equal(fourth.history.sameActionStreak, 4);
  assert.equal(fourth.stats.hunger - beforeFourth, 13);
});

test("direct action resets sub-tick elapsed remainder at the care moment", () => {
  const now = Date.now();
  const run = createRun({ lastUpdatedAt: now - 90000 });

  const result = performAction(run, "feed", now);

  assert.equal(result.ok, true);
  assert.equal(result.run.lastUpdatedAt, now);
  assert.equal(result.run.stats.hunger, 91);
});

test("minigame care event records source action without applying action rewards", () => {
  const run = createRun({ stats: { cleanliness: 10 } });
  const now = Date.now() + 1000;
  const next = recordMinigameCareEvent(run, { id: "bubbleWash", sourceAction: "wash" }, now);

  assert.equal(getCareActionForMinigame({ sourceAction: "wash" }), "wash");
  assert.equal(next.history.washCount, 1);
  assert.equal(next.history.totalActionCount, 1);
  assert.deepEqual(next.history.recentActions.slice(-1), ["wash"]);
  assert.equal(next.stats.cleanliness, 10);
  assert.equal(next.lastUpdatedAt, now);
});

test("minigame care event ignores non-core source actions", () => {
  const run = createRun();
  const next = recordMinigameCareEvent(run, { id: "clueFind", sourceAction: "explore" });

  assert.equal(getCareActionForMinigame({ sourceAction: "explore" }), null);
  assert.equal(next, run);
});
