import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";

const ROOT = resolve(process.cwd());
const URL = "http://127.0.0.1:8000/";
const OUT = resolve(ROOT, "tmp", "visual-qa", "phaser-cdp.png");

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
  await mkdir(resolve(ROOT, "tmp", "visual-qa"), { recursive: true });
  await ensureAppServer();
  const port = await freePort();
  const profile = resolve(ROOT, "tmp", "visual-qa", `phaser-cdp-profile-${Date.now()}`);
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
  await sleep(5000);
  const state = await evalPage(cdp, () => ({
    canvas: Boolean(document.querySelector("canvas")),
    appHtml: document.querySelector("#app")?.innerHTML.slice(0, 300),
    bodyText: document.body.innerText,
    scripts: Array.from(document.scripts).map((script) => script.src),
    location: location.href
  }));
  const shot = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await writeFile(OUT, Buffer.from(shot.data, "base64"));
  console.log(JSON.stringify({ state, logs, screenshot: OUT }, null, 2));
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
