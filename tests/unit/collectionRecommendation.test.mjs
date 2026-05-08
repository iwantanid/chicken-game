import test from "node:test";
import assert from "node:assert/strict";
import { createContentRepository } from "../../src/data/contentRepository.js";
import { createDefaultSave } from "../../src/systems/gameState.js";
import { registerAdult } from "../../src/systems/collectionSystem.js";
import { getRecommendedCollectionTarget } from "../../src/systems/recommendationSystem.js";

test("adult registration is unique and increments completed runs", () => {
  const collection = createDefaultSave().collection;
  const first = registerAdult(collection, "leaf_care_adult_balanced");
  const second = registerAdult(first, "leaf_care_adult_balanced");

  assert.deepEqual(second.discoveredAdults, ["leaf_care_adult_balanced"]);
  assert.equal(second.completedRuns, 2);
});

test("recommendation prefers undiscovered adult from same egg theme", () => {
  const content = createContentRepository(null);
  const collection = {
    ...createDefaultSave().collection,
    discoveredAdults: ["leaf_care_adult_balanced"]
  };

  const recommendation = getRecommendedCollectionTarget(collection, content, "egg_leaf");

  assert.equal(recommendation.completed, false);
  assert.ok(recommendation.adultId.startsWith("leaf_"));
});

test("recommendation returns completed message when all MVP adults are discovered", () => {
  const content = createContentRepository(null);
  const allAdultIds = content.getAdults().map((adult) => adult.id);
  const collection = {
    ...createDefaultSave().collection,
    discoveredAdults: allAdultIds
  };

  const recommendation = getRecommendedCollectionTarget(collection, content, "egg_leaf");

  assert.equal(recommendation.completed, true);
});

