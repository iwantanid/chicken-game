import test from "node:test";
import assert from "node:assert/strict";
import { addStats, clampStat, createDefaultSave, createNewRun } from "../../src/systems/gameState.js";

test("default save starts without a current run", () => {
  const save = createDefaultSave();

  assert.equal(save.currentRun, null);
  assert.equal(save.collection.completedRuns, 0);
  assert.equal(save.version, 1);
});

test("new run starts at egg stage with initial stats", () => {
  const run = createNewRun("egg_leaf");

  assert.equal(run.stage, "egg");
  assert.equal(run.eggId, "egg_leaf");
  assert.equal(run.creatureId, "egg_leaf");
  assert.equal(run.stats.hunger, 70);
  assert.equal(run.stats.growth, 0);
});

test("stat helpers clamp values to 0-100", () => {
  assert.equal(clampStat(150), 100);
  assert.equal(clampStat(-20), 0);

  const stats = addStats({ hunger: 95, energy: 3 }, { hunger: 20, energy: -10 });

  assert.equal(stats.hunger, 100);
  assert.equal(stats.energy, 0);
});

