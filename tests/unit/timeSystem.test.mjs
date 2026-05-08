import test from "node:test";
import assert from "node:assert/strict";
import { createRun } from "../helpers/runFactory.mjs";
import { applyElapsedTime, getGameMinutesElapsed } from "../../src/systems/timeSystem.js";

test("real minutes convert to scaled game minutes", () => {
  const start = 100000;
  const end = start + 3 * 60000;

  assert.equal(getGameMinutesElapsed(start, end), 30);
});

test("elapsed time applies decay per game 10 minute tick", () => {
  const now = Date.now();
  const run = createRun({ lastUpdatedAt: now - 60000 });

  const next = applyElapsedTime(run, now);

  assert.equal(next.stats.hunger, 66);
  assert.equal(next.stats.happiness, 68);
  assert.equal(next.stats.cleanliness, 67);
  assert.equal(next.stats.energy, 67);
});

test("elapsed time under one game tick does not decay stats", () => {
  const now = Date.now();
  const run = createRun({ lastUpdatedAt: now - 5000 });

  const next = applyElapsedTime(run, now);

  assert.equal(next.stats.hunger, 70);
  assert.equal(next.stats.energy, 70);
});

test("time-only elapsed updates preserve sub-tick remainder", () => {
  const now = Date.now();
  const run = createRun({ lastUpdatedAt: now - 90000 });

  const next = applyElapsedTime(run, now);

  assert.equal(next.stats.hunger, 66);
  assert.equal(next.lastUpdatedAt, now - 30000);
});
