import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

test("required planning and task files exist", () => {
  for (const file of [
    "gameplan.md",
    "minigameplan.md",
    "architecture.md",
    "coder_task1.md",
    "coder_task2.md",
    "coder_task3.md",
    "coder_task4.md"
  ]) {
    assert.equal(existsSync(join(root, file)), true, `${file} should exist`);
  }
});

test("index.html has app root and module entry", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");

  assert.match(html, /id="app"/);
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.match(html, /type="module"/);
});

test("main entry boots the Phaser game module", () => {
  const entry = readFileSync(join(root, "src", "main.js"), "utf8");
  const gameMain = readFileSync(join(root, "src", "game", "main.js"), "utf8");

  assert.match(entry, /import\s+"\.\/game\/main\.js";/);
  assert.match(gameMain, /window\.__CHICKEN_GAME__\s*=\s*new Phaser\.Game\(config\)/);
  assert.match(gameMain, /SplashScene/);
  assert.match(gameMain, /EggSelectScene/);
  assert.match(gameMain, /CareScene/);
  assert.match(gameMain, /CollectionScene/);
  assert.match(gameMain, /ResultScene/);
});

test("core modules can be imported in Node", async () => {
  const modules = [
    "../../src/data/contentRepository.js",
    "../../src/systems/gameState.js",
    "../../src/systems/actionSystem.js",
    "../../src/systems/hatchSystem.js",
    "../../src/systems/evolutionSystem.js",
    "../../src/systems/minigameRewardSystem.js"
  ];

  for (const modulePath of modules) {
    const imported = await import(modulePath);
    assert.ok(imported);
  }
});
