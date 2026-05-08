import test from "node:test";
import assert from "node:assert/strict";
import { createContentRepository } from "../../src/data/contentRepository.js";
import { canHatch, decideChild } from "../../src/systems/hatchSystem.js";
import { canEvolve, decideAdultResultType } from "../../src/systems/evolutionSystem.js";
import { createChildRun, createRun } from "../helpers/runFactory.mjs";

test("egg can hatch after six actions", () => {
  const run = createRun({ history: { totalActionCount: 6 } });

  assert.equal(canHatch(run, Date.now()), true);
});

test("egg can hatch after enough game time", () => {
  const now = Date.now();
  const run = createRun({ stageStartedAt: now - 3 * 60000 });

  assert.equal(canHatch(run, now), true);
});

test("child decision prefers play only when play score is greater", () => {
  const content = createContentRepository(null);
  const playRun = createRun({ history: { playCount: 4, feedCount: 1, washCount: 1, sleepCount: 1 } });
  const careRun = createRun({ history: { playCount: 2, feedCount: 1, washCount: 1, sleepCount: 0 } });

  assert.equal(decideChild(playRun, content).personality, "play");
  assert.equal(decideChild(careRun, content).personality, "care");
});

test("child can evolve with growth 100 or enough game time", () => {
  const now = Date.now();

  assert.equal(canEvolve(createChildRun({ stats: { growth: 100 } }), now), true);
  assert.equal(canEvolve(createChildRun({ stageStartedAt: now - 12 * 60000 }), now), true);
});

test("adult result type follows neglect balanced signature priority", () => {
  const neglect = createChildRun({ stats: { hunger: 10, happiness: 10, cleanliness: 70, energy: 70 } });
  const balanced = createChildRun({
    stats: { hunger: 80, happiness: 80, cleanliness: 80, energy: 80 },
    history: { feedCount: 3, playCount: 3, washCount: 3, sleepCount: 3, totalActionCount: 12 }
  });
  const signature = createChildRun({
    stats: { hunger: 80, happiness: 80, cleanliness: 80, energy: 80 },
    history: { feedCount: 8, playCount: 1, washCount: 1, sleepCount: 1, totalActionCount: 11 }
  });

  assert.equal(decideAdultResultType(neglect), "neglect");
  assert.equal(decideAdultResultType(balanced), "balanced");
  assert.equal(decideAdultResultType(signature), "signature");
});

