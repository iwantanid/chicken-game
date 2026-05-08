import { createNewRun } from "../../src/systems/gameState.js";
import { ensureWish } from "../../src/systems/wishSystem.js";

export function createRun(overrides = {}) {
  const run = ensureWish(createNewRun(overrides.eggId ?? "egg_leaf"));
  return deepMerge(run, overrides);
}

export function createChildRun(overrides = {}) {
  return createRun({
    stage: "child",
    creatureId: "leaf_child_care",
    stats: { growth: 0 },
    ...overrides
  });
}

export function performActionsWithCooldown(performAction, run, actions, startTime = Date.now()) {
  let nextRun = run;
  let now = startTime;
  for (const action of actions) {
    now += 25000;
    const result = performAction(nextRun, action, now);
    if (!result.ok) {
      throw new Error(`Action failed unexpectedly: ${action} / ${result.message}`);
    }
    nextRun = result.run;
  }
  return { run: nextRun, now };
}

export function deepMerge(target, source) {
  if (!source || typeof source !== "object") return target;
  const output = Array.isArray(target) ? [...target] : { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      output[key] = deepMerge(output[key] ?? {}, value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

