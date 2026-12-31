// Drives headless Chrome over the DevTools protocol, with no dependencies.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CHROME = process.env.CHROME ?? "google-chrome";
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openBrowser() {
  const out = fileURLToPath(new URL("out/", import.meta.url));
  mkdirSync(out, { recursive: true });
  const profile = mkdtempSync(`${out}chrome-`);
  const child = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--disable-gpu", "--mute-audio", "--lang=en-US",
    "--autoplay-policy=no-user-gesture-required", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  // A script that gives up must not leave Chrome running.
  const kill = () => child.kill();
  process.once("exit", kill);
  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    child.stderr.on("data", (chunk) => {
      log += chunk;
      const match = log.match(/DevTools listening on (ws:\S+)/);
      if (match) resolve(match[1]);
    });
    child.on("exit", () => reject(new Error(`chrome exited: ${log}`)));
  });
  const { host } = new URL(endpoint);
  return {
    async newPage(width, height, { mobile = false, reducedMotion = false } = {}) {
      const target = await (await fetch(`http://${host}/json/new?about:blank`, { method: "PUT" })).json();
      const page = await connect(target.webSocketDebuggerUrl);
      await page.send("Page.enable");
      await page.send("Runtime.enable");
      await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      if (mobile) await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      if (reducedMotion) {
        await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      }
      return page;
    },
    async close() {
      const gone = new Promise((resolve) => child.on("exit", resolve));
      const page = await connect(endpoint);
      page.send("Browser.close");
      await gone;
      process.off("exit", kill);
      // Chrome's helpers may write for a moment longer; a leftover folder in tests/out is harmless.
      for (let i = 0; i < 10; i++) {
        try {
          rmSync(profile, { recursive: true, force: true });
          return;
        } catch {
          await sleep(100);
        }
      }
    },
  };
}

async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve) => socket.addEventListener("open", resolve));
  const waiting = new Map();
  const errors = [];
  let id = 0;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      waiting.get(message.id)?.(message);
      waiting.delete(message.id);
    } else if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      errors.push(message.params.args.map((a) => a.description ?? a.value).join(" "));
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
  const page = {
    send,
    errors,
    async evaluate(expression) {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    async waitFor(expression, timeout = 10000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await page.evaluate(expression).catch(() => false)) return;
        await sleep(30);
      }
      throw new Error(`timed out waiting for ${expression}; errors: ${errors.join("; ")}`);
    },
    async goto(url) {
      await send("Page.navigate", { url });
      await page.waitFor(`document.body?.dataset.screen && document.body.dataset.screen !== "loading"`);
    },
    async key(code) {
      await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: code });
      await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: code });
    },
    async screenshot(file) {
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(file, Buffer.from(data, "base64"));
    },
  };
  return page;
}
