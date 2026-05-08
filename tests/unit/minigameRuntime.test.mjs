import test from "node:test";
import assert from "node:assert/strict";
import { MINIGAMES } from "../../src/data/minigames.js";
import { createMinigameSession } from "../../src/minigames/registry.js";

test("all minigame factories create the common session contract", () => {
  for (const minigame of MINIGAMES) {
    const session = createMinigameSession(minigame.id, { minigame, run: null, durationMs: minigame.durationSec * 1000 });

    assert.ok(session, `${minigame.id} session should exist`);
    assert.equal(session.id, minigame.id);
    assert.equal(typeof session.setup, "function");
    assert.equal(typeof session.update, "function");
    assert.equal(typeof session.handleInput, "function");
    assert.equal(typeof session.finish, "function");
    assert.equal(typeof session.destroy, "function");

    assert.doesNotThrow(() => {
      session.handleInput({ type: "pointercancel", x: 0, y: 0, width: 1, height: 1, target: null });
    });

    const result = session.finish();
    assert.equal(typeof result.score, "number");
    assert.equal(typeof result.maxScore, "number");
    assert.ok(result.maxScore > 0);

    assert.doesNotThrow(() => session.destroy());
  }
});

test("all minigames expose short Korean help text for the runtime", () => {
  for (const minigame of MINIGAMES) {
    assert.ok(minigame.instruction.length > 0 && minigame.instruction.length <= 24);
    assert.ok(minigame.visualHint.length > 0 && minigame.visualHint.length <= 28);
    assert.ok(minigame.primaryStatLabel.length > 0);
    assert.doesNotMatch(minigame.instruction, /\b(feed|play|wash|sleep|explore|trait|grade)\b/i);
    assert.doesNotMatch(minigame.visualHint, /\b(feed|play|wash|sleep|explore|trait|grade)\b/i);
    assert.doesNotMatch(minigame.primaryStatLabel, /\b(feed|play|wash|sleep|explore|trait|grade)\b/i);
  }
});
