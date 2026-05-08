import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

test("browser QA entrypoint follows Phaser flow", () => {
  const browserQa = readFileSync(join(root, "tools", "qa-browser-flow.mjs"), "utf8");

  assert.match(browserQa, /qa-phaser-flow\.mjs/);
  assert.doesNotMatch(browserQa, /screen--/);
  assert.doesNotMatch(browserQa, /minigame-chip/);
  assert.doesNotMatch(browserQa, /chicken-game-save-v1/);
});

test("Phaser flow QA checks scenes and canvas input instead of DOM screens", () => {
  const flowQa = readFileSync(join(root, "tools", "qa-phaser-flow.mjs"), "utf8");

  assert.match(flowQa, /chicken-game-save-v3-phaser/);
  assert.match(flowQa, /waitForScene/);
  assert.match(flowQa, /EggSelectScene/);
  assert.match(flowQa, /CareScene/);
  assert.match(flowQa, /CollectionScene/);
  assert.match(flowQa, /ResultScene/);
  assert.match(flowQa, /Input\.dispatchMouseEvent/);
  assert.match(flowQa, /#app canvas/);
  assert.doesNotMatch(flowQa, /screen--/);
  assert.doesNotMatch(flowQa, /minigame-chip/);
  assert.doesNotMatch(flowQa, /chicken-game-save-v1/);
});

test("Phaser smoke QA stays canvas-based", () => {
  const smokeQa = readFileSync(join(root, "tools", "qa-phaser-smoke.mjs"), "utf8");

  assert.match(smokeQa, /document\.querySelector\("canvas"\)/);
  assert.match(smokeQa, /Page\.captureScreenshot/);
  assert.doesNotMatch(smokeQa, /screen--/);
  assert.doesNotMatch(smokeQa, /minigame-chip/);
  assert.doesNotMatch(smokeQa, /chicken-game-save-v1/);
});
