import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";

const ROOT = resolve(process.cwd());
const URL = "http://127.0.0.1:8000/";
const OUT = resolve(ROOT, "tmp", "visual-qa", "collection-grid.png");
const STORAGE_KEY = "chicken-game-save-v3-phaser";

let browser;

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  if (browser && !browser.killed) browser.kill();
});

async function main() {
  await mkdir(resolve(ROOT, "tmp", "visual-qa"), { recursive: true });
  const port = await freePort();
  const profile = resolve(ROOT, "tmp", "visual-qa", `collection-profile-${Date.now()}`);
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
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    const list = await response.json();
    return list.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
  }, 15000);

  const cdp = await Cdp.connect(target.webSocketDebuggerUrl);
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Runtime.evaluate", {
    expression: `
      localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(createCollectionFixture()))});
      location.reload();
    `
  });
  await sleep(5000);
  const clickPoint = await evalPage(cdp, () => {
    const rect = document.querySelector("canvas").getBoundingClientRect();
    return {
      x: rect.left + rect.width * (195 / 390),
      y: rect.top + rect.height * (772 / 844)
    };
  });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: clickPoint.x, y: clickPoint.y });
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: clickPoint.x, y: clickPoint.y, button: "left", clickCount: 1 });
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: clickPoint.x, y: clickPoint.y, button: "left", clickCount: 1 });
  await sleep(2500);

  const state = await evalPage(cdp, () => ({
    canvas: Boolean(document.querySelector("canvas")),
    location: location.href,
    savedCollectionCount: (() => {
      try {
        const parsed = JSON.parse(localStorage.getItem("chicken-game-save-v3-phaser") ?? "{}");
        return Array.isArray(parsed.collection) ? parsed.collection.length : parsed.collection?.discoveredAdults?.length ?? 0;
      } catch {
        return -1;
      }
    })()
  }));
  const shot = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await writeFile(OUT, Buffer.from(shot.data, "base64"));
  console.log(JSON.stringify({ state, screenshot: OUT }, null, 2));
  await cdp.close();
}

function createCollectionFixture() {
  return {
    version: 3,
    run: null,
    collectionTab: "creatures",
    collection: {
      discoveredAdults: [
        "leaf_care_adult_lovely",
        "drop_care_adult_lovely",
        "spark_care_adult_lovely",
        "flame_care_adult_lovely",
        "leaf_play_adult_wild",
        "cloud_care_adult_lovely",
        "drop_play_adult_wild",
        "moon_play_adult_wild",
        "spark_play_adult_wild",
        "stone_care_adult_lovely",
        "berry_play_adult_wild",
        "leaf_care_adult_balanced",
        "drop_care_adult_balanced"
      ]
    },
    stickers: { owned: [], newlyEarned: [] },
    progress: { collectionVisits: 0, dailyPromise: null, stickerMilestones: {} }
  };
}

async function evalPage(cdp, fn) {
  const result = await cdp.send("Runtime.evaluate", { expression: `(${fn.toString()})()`, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (!msg.id) return;
      const pending = this.pending.get(msg.id);
      if (!pending) return;
      this.pending.delete(msg.id);
      msg.error ? pending.reject(new Error(msg.error.message)) : pending.resolve(msg.result ?? {});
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

  async close() {
    this.ws.close();
  }
}

async function waitFor(check, timeout) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const value = await check();
      if (value) return value;
    } catch {
      // Keep polling while the browser opens its debug endpoint.
    }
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
