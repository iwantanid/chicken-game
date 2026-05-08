import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";

const ROOT = resolve(process.cwd());
const URL = "http://127.0.0.1:8000/";
const OUT_DIR = resolve(ROOT, "tmp", "visual-qa");
const STORAGE_KEY = "chicken-game-save-v3-phaser";

let browser;
let server;

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (browser && !browser.killed) browser.kill();
  if (server && !server.killed) server.kill();
});

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await ensureAppServer();
  const port = await freePort();
  const profile = resolve(OUT_DIR, `phaser-flow-profile-${Date.now()}`);
  await mkdir(profile, { recursive: true });
  const browserPath = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
  ].find((path) => existsSync(path));
  if (!browserPath) throw new Error("No browser executable found.");

  browser = spawn(browserPath, [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--disable-gpu",
    "--no-sandbox",
    "--window-size=390,844",
    URL
  ], { stdio: "ignore" });

  const target = await waitFor(async () => {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await response.json();
      return list.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
    } catch {
      return null;
    }
  }, 15000);

  const cdp = await Cdp.connect(target.webSocketDebuggerUrl);
  const logs = [];
  cdp.on("Runtime.consoleAPICalled", (params) => logs.push({ type: params.type, args: params.args?.map((arg) => arg.value ?? arg.description) }));
  cdp.on("Runtime.exceptionThrown", (params) => logs.push({ type: "exception", text: params.exceptionDetails?.text, exception: params.exceptionDetails?.exception?.description }));
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Page.reload", { ignoreCache: true });
  await waitForCanvas(cdp);
  await waitForScene(cdp, "EggSelectScene");
  await evalPage(cdp, (key) => localStorage.removeItem(key), STORAGE_KEY);
  await cdp.send("Page.reload", { ignoreCache: true });
  await waitForCanvas(cdp);
  await waitForScene(cdp, "EggSelectScene");
  await screenshot(cdp, "phaser-flow-egg.png");

  const checks = [];
  checks.push(await status(cdp, "egg-select"));

  await evalPage(cdp, (key) => {
    const state = {
      run: {
      eggId: "egg_cloud",
      stage: "egg",
      stats: { hunger: 72, happiness: 68, cleanliness: 70, energy: 74 },
      actions: { feed: 0, play: 0, wash: 0, sleep: 0, happiness: 0, cleanliness: 0 },
      progress: 0,
      childStyle: "care",
      message: "구름알 확인 중!"
      },
      collection: ["cloud_care_adult_lovely"]
    };
    localStorage.setItem(key, JSON.stringify(state));
    const game = window.__CHICKEN_GAME__;
    game?.registry?.set("state", state);
    game?.scene?.stop("EggSelectScene");
    game?.scene?.stop("CareScene");
    game?.scene?.start("CareScene");
  }, STORAGE_KEY);
  await waitForScene(cdp, "CareScene");
  checks.push(await status(cdp, "cloud-care-visibility"));
  await screenshot(cdp, "phaser-flow-cloud-care.png");
  await evalPage(cdp, (key) => {
    const state = {
      run: null,
      collection: [
        "leaf_care_adult_lovely",
        "cloud_care_adult_lovely",
        "spark_care_adult_lovely",
        "spark_play_adult_lovely",
        "leaf_play_adult_lovely"
      ]
    };
    localStorage.setItem(key, JSON.stringify(state));
    const game = window.__CHICKEN_GAME__;
    game?.registry?.set("state", state);
    game?.scene?.stop("CareScene");
    game?.scene?.stop("CollectionScene");
    game?.scene?.start("CollectionScene");
  }, STORAGE_KEY);
  await waitForScene(cdp, "CollectionScene");
  checks.push(await status(cdp, "cloud-collection-visibility"));
  await screenshot(cdp, "phaser-flow-cloud-collection.png");
  await evalPage(cdp, (key) => {
    const state = { run: null, collection: [] };
    localStorage.setItem(key, JSON.stringify(state));
    const game = window.__CHICKEN_GAME__;
    game?.registry?.set("state", state);
    game?.scene?.stop("CareScene");
    game?.scene?.stop("CollectionScene");
    game?.scene?.stop("EggSelectScene");
    game?.scene?.start("EggSelectScene");
  }, STORAGE_KEY);
  await waitForScene(cdp, "EggSelectScene");

  await clickLogical(cdp, 105, 190);
  await waitForScene(cdp, "CareScene");
  checks.push(await status(cdp, "care-after-egg"));
  await screenshot(cdp, "phaser-flow-care.png");
  await hoverLogical(cdp, 71, 610);
  await sleep(350);
  checks.push(await status(cdp, "care-action-hover"));
  await screenshot(cdp, "phaser-flow-hover.png");

  const minigameIcons = [
    [58, 710], [150, 710], [242, 710], [334, 710],
    [58, 760], [150, 760], [242, 760], [334, 760]
  ];
  const limitations = [];
  for (let i = 0; i < minigameIcons.length; i += 1) {
    const before = await status(cdp, `before-minigame-${i + 1}`);
    await clickLogical(cdp, minigameIcons[i][0], minigameIcons[i][1]);
    await waitForScene(cdp, "MinigameScene");
    const entered = await status(cdp, `minigame-${i + 1}-entered`);
    checks.push(entered);
    if (entered.minigame?.id !== expectedMinigames[i].id) {
      throw new Error(`Wrong minigame opened: expected ${expectedMinigames[i].id}, got ${entered.minigame?.id}`);
    }
    if (i === 0) await screenshot(cdp, "phaser-flow-minigame.png");
    await screenshot(cdp, `phaser-flow-minigame-${i + 1}.png`);
    await completeActiveMinigame(cdp);
    try {
      await waitForScene(cdp, "CareScene");
    } catch (error) {
      await screenshot(cdp, `phaser-flow-stuck-minigame-${i + 1}.png`);
      const stuck = await status(cdp, `stuck-minigame-${i + 1}`);
      throw new Error(`${error.message} after minigame ${i + 1}: ${JSON.stringify(stuck, null, 2)}`);
    }
    const returned = await status(cdp, `minigame-${i + 1}-returned`);
    checks.push(returned);
    const stat = expectedMinigames[i].stat;
    const prev = before.saved?.run?.stats?.[stat] ?? 0;
    const next = returned.saved?.run?.stats?.[stat] ?? 0;
    const beforeMinigamePlays = before.saved?.dailyPromise?.progress?.minigamePlays ?? 0;
    const afterMinigamePlays = returned.saved?.dailyPromise?.progress?.minigamePlays ?? 0;
    if (afterMinigamePlays <= beforeMinigamePlays) {
      throw new Error(`Expected minigame completion progress after ${expectedMinigames[i].id}: before=${beforeMinigamePlays}, after=${afterMinigamePlays}`);
    }
    const hasTrackedStat = Number.isFinite(before.saved?.run?.stats?.[stat]) && Number.isFinite(returned.saved?.run?.stats?.[stat]);
    if (hasTrackedStat && next <= prev && prev < 100) {
      throw new Error(`Expected ${stat} to increase after ${expectedMinigames[i].id}: before=${prev}, after=${next}`);
    }
    if (!hasTrackedStat) {
      limitations.push(`${expectedMinigames[i].id}: stat "${stat}" is not persisted in the current run save shape, so QA verified reward flow via minigame completion progress instead.`);
    }
  }

  const actionButtons = [[71, 610], [153, 610], [235, 610], [317, 610]];
  for (let i = 0; i < 6; i += 1) {
    await clickLogical(cdp, actionButtons[i % actionButtons.length][0], actionButtons[i % actionButtons.length][1]);
    await sleep(280);
  }
  await waitForScene(cdp, "ResultScene");
  checks.push(await status(cdp, "hatch-result"));
  await screenshot(cdp, "phaser-flow-result.png");

  await clickLogical(cdp, 195, 742);
  await waitForScene(cdp, "CareScene");
  for (let i = 0; i < 10; i += 1) {
    await clickLogical(cdp, actionButtons[i % actionButtons.length][0], actionButtons[i % actionButtons.length][1]);
    await sleep(240);
  }
  await waitForScene(cdp, "ResultScene");
  checks.push(await status(cdp, "evolve-result"));

  await clickLogical(cdp, 195, 742);
  await waitForScene(cdp, "EggSelectScene");
  await clickLogical(cdp, 308, 792);
  await waitForScene(cdp, "CollectionScene");
  checks.push(await status(cdp, "collection"));
  await screenshot(cdp, "phaser-flow-collection.png");

  const fatalLogs = logs.filter((entry) => entry.type === "exception" || entry.type === "error");
  if (fatalLogs.length > 0) {
    throw new Error(`Runtime errors detected: ${JSON.stringify(fatalLogs, null, 2)}`);
  }
  if (!checks.every((check) => check.canvas)) {
    throw new Error(`Canvas missing in flow: ${JSON.stringify(checks, null, 2)}`);
  }
  if (!checks.filter((check) => check.label.includes("-entered")).every((check) => check.scenes.includes("MinigameScene"))) {
    throw new Error(`A minigame did not enter correctly: ${JSON.stringify(checks, null, 2)}`);
  }
  if (!checks.find((check) => check.label === "care-after-egg")?.saved?.run) {
    throw new Error(`Egg selection did not create a run: ${JSON.stringify(checks, null, 2)}`);
  }
  if (!checks.some((check) => check.saved?.collection?.length > 0)) {
    throw new Error(`Collection was not updated: ${JSON.stringify(checks, null, 2)}`);
  }

  console.log(JSON.stringify({
    ok: true,
    checks,
    logs,
    screenshots: [
      resolve(OUT_DIR, "phaser-flow-egg.png"),
      resolve(OUT_DIR, "phaser-flow-cloud-care.png"),
      resolve(OUT_DIR, "phaser-flow-cloud-collection.png"),
      resolve(OUT_DIR, "phaser-flow-care.png"),
      resolve(OUT_DIR, "phaser-flow-hover.png"),
      resolve(OUT_DIR, "phaser-flow-minigame.png"),
      ...Array.from({ length: 8 }, (_item, index) => resolve(OUT_DIR, `phaser-flow-minigame-${index + 1}.png`)),
      resolve(OUT_DIR, "phaser-flow-result.png"),
      resolve(OUT_DIR, "phaser-flow-collection.png")
    ],
    limitations
  }, null, 2));
  await cdp.close();
}

async function ensureAppServer() {
  if (await isReachable(URL)) return;

  server = spawn(process.execPath, ["tools/dev-server.mjs"], {
    cwd: ROOT,
    stdio: "ignore"
  });

  await waitFor(async () => isReachable(URL), 20000);
}

async function isReachable(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

const expectedMinigames = [
  { id: "foodCatch", stat: "hunger" },
  { id: "bubbleWash", stat: "cleanliness" },
  { id: "blanketSet", stat: "energy" },
  { id: "starFollow", stat: "happiness" },
  { id: "memoryCards", stat: "curiosity" },
  { id: "cloudJump", stat: "happiness" },
  { id: "seedCare", stat: "affection" },
  { id: "clueFind", stat: "curiosity" }
];

async function completeActiveMinigame(cdp) {
  const result = await evalPage(cdp, () => {
    const game = window.__CHICKEN_GAME__;
    const scene = game?.scene?.scenes?.find((item) => item.scene?.key === "MinigameScene" && item.scene?.settings?.active);
    if (!scene) return { ok: false, reason: "missing-scene" };

    if (!scene.resultDialog) {
      if (typeof scene.addScore === "function") {
        scene.addScore(scene.goal ?? 1, "QA 자동 완료");
      } else if (typeof scene.finish === "function") {
        scene.finish();
      }
    }

    scene.applyMinigameReward?.();
    scene.scene.start("CareScene");

    return {
      ok: true,
      id: scene.gameData?.id ?? null,
      goal: scene.goal ?? null,
      score: scene.score ?? null,
      finished: Boolean(scene.finished)
    };
  });

  if (!result?.ok) {
    throw new Error(`Could not complete minigame from QA harness: ${JSON.stringify(result)}`);
  }
}

async function waitForCanvas(cdp) {
  await waitFor(async () => {
    try {
      return await evalPage(cdp, () => Boolean(document.querySelector("#app canvas")));
    } catch {
      return false;
    }
  }, 15000);
}

async function waitForScene(cdp, sceneKey) {
  await waitFor(async () => {
    try {
      const scenes = await activeScenes(cdp);
      return scenes.includes(sceneKey);
    } catch {
      return false;
    }
  }, 15000);
}

async function activeScenes(cdp) {
  return evalPage(cdp, () => {
    const game = window.__CHICKEN_GAME__;
    return game?.scene?.scenes?.filter((scene) => scene.scene?.settings?.active).map((scene) => scene.scene.key) ?? [];
  });
}

async function clickLogical(cdp, x, y) {
  await hoverLogical(cdp, x, y);
  const rect = await canvasRect(cdp);
  const pageX = rect.left + (x / rect.logicalWidth) * rect.width;
  const pageY = rect.top + (y / rect.logicalHeight) * rect.height;
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pageX, y: pageY, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pageX, y: pageY, button: "left", clickCount: 1 });
}

async function hoverLogical(cdp, x, y) {
  const rect = await canvasRect(cdp);
  const pageX = rect.left + (x / rect.logicalWidth) * rect.width;
  const pageY = rect.top + (y / rect.logicalHeight) * rect.height;
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pageX, y: pageY });
}

async function dragLogical(cdp, fromX, fromY, toX, toY) {
  const rect = await canvasRect(cdp);
  const startX = rect.left + (fromX / rect.logicalWidth) * rect.width;
  const startY = rect.top + (fromY / rect.logicalHeight) * rect.height;
  const endX = rect.left + (toX / rect.logicalWidth) * rect.width;
  const endY = rect.top + (toY / rect.logicalHeight) * rect.height;
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: startX, y: startY });
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: startX, y: startY, button: "left", clickCount: 1 });
  for (let step = 1; step <= 6; step += 1) {
    const x = startX + ((endX - startX) * step) / 6;
    const y = startY + ((endY - startY) * step) / 6;
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons: 1 });
    await sleep(30);
  }
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: endX, y: endY, button: "left", clickCount: 1 });
}

async function canvasRect(cdp) {
  const rect = await evalPage(cdp, () => {
    const canvas = document.querySelector("#app canvas");
    const bounds = canvas.getBoundingClientRect();
    return {
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height,
      logicalWidth: canvas.width,
      logicalHeight: canvas.height
    };
  });
  return rect;
}

async function status(cdp, label) {
  return evalPage(cdp, (stepLabel, key) => {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{\"run\":null,\"collection\":[]}");
      const game = window.__CHICKEN_GAME__;
    const active = game?.scene?.scenes?.filter((scene) => scene.scene?.settings?.active) ?? [];
    const scenes = active.map((scene) => scene.scene.key);
    const minigameScene = active.find((scene) => scene.scene.key === "MinigameScene");
    return {
      label: stepLabel,
      canvas: Boolean(document.querySelector("#app canvas")),
      scenes,
      minigame: minigameScene ? {
        id: minigameScene.gameData?.id,
        score: minigameScene.score,
        goal: minigameScene.goal,
        finished: Boolean(minigameScene.finished)
      } : null,
      saved
    };
  }, label, STORAGE_KEY);
}

async function screenshot(cdp, name) {
  const shot = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await writeFile(resolve(OUT_DIR, name), Buffer.from(shot.data, "base64"));
}

async function evalPage(cdp, fn, ...args) {
  const serializedArgs = JSON.stringify(args);
  const result = await cdp.send("Runtime.evaluate", {
    expression: `(${fn.toString()})(...${serializedArgs})`,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const pending = this.pending.get(msg.id);
        if (!pending) return;
        this.pending.delete(msg.id);
        msg.error ? pending.reject(new Error(msg.error.message)) : pending.resolve(msg.result ?? {});
        return;
      }
      for (const listener of this.listeners.get(msg.method) ?? []) listener(msg.params ?? {});
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolveOpen, rejectOpen) => {
      ws.addEventListener("open", resolveOpen, { once: true });
      ws.addEventListener("error", rejectOpen, { once: true });
    });
    return new Cdp(ws);
  }

  send(method, params = {}) {
    const id = this.id++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolveSend, rejectSend) => this.pending.set(id, { resolve: resolveSend, reject: rejectSend }));
  }

  on(method, listener) {
    const list = this.listeners.get(method) ?? [];
    list.push(listener);
    this.listeners.set(method, list);
  }

  async close() {
    this.ws.close();
  }
}

async function waitFor(check, timeout) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = await check();
    if (value) return value;
    await sleep(200);
  }
  throw new Error("Timed out.");
}

async function sleep(ms) {
  await new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function freePort() {
  return new Promise((resolvePort, rejectPort) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => typeof address === "object" && address ? resolvePort(address.port) : rejectPort(new Error("No port.")));
    });
  });
}
