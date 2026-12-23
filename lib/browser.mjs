import { spawn } from "node:child_process";
import { randomUUID, createHash } from "node:crypto";
import fs from "node:fs";
import { join, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { read } from "./setup.mjs";

function executable() {
  const bins = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  const bin = bins.find((path) => isAbsolute(path) && fs.existsSync(path));
  if (!bin) throw Error("Chrome ou Edge não encontrado");
  return bin;
}

async function connect(profile, child, signal, origin) {
  const portFile = join(profile, "DevToolsActivePort");
  while (!fs.existsSync(portFile)) {
    if (child.exitCode !== null)
      throw Error("Navegador encerrou antes de iniciar");
    await delay(100, undefined, { signal });
  }
  const [port, path] = fs.readFileSync(portFile, "utf8").split(/\r?\n/);
  if (!/^\d+$/.test(port) || !/^\/devtools\/browser\/[\w-]+$/.test(path))
    throw Error("Endpoint local inválido");
  const ws = new WebSocket("ws://127.0.0.1:" + port + path);
  signal.addEventListener("abort", () => ws.close(), { once: true });
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(Error("Falha de conexão local"));
    ws.onclose = () => reject(Error("Navegador desconectado"));
  });
  let id = 0;
  // Negative IDs isolate asynchronous interception replies from sequential commands.
  let interception = 0;
  ws.addEventListener("message", ({ data }) => {
    const event = JSON.parse(data);
    if (event.method !== "Fetch.requestPaused") return;
    const { requestId, request } = event.params;
    const allowed = request.url.startsWith(origin + "/");
    ws.send(
      JSON.stringify({
        id: --interception,
        sessionId: event.sessionId,
        method: allowed ? "Fetch.continueRequest" : "Fetch.failRequest",
        params: allowed
          ? { requestId }
          : { requestId, errorReason: "BlockedByClient" },
      }),
    );
  });
  return (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      ws.onclose = () => reject(Error("Navegador desconectado"));
      ws.onmessage = ({ data }) => {
        const reply = JSON.parse(data);
        if (reply.id !== id) return;
        if (reply.error) reject(Error("Falha em " + method));
        else resolve(reply.result);
      };
      ws.send(JSON.stringify({ id: ++id, method, params, sessionId }));
    });
}

async function probe(url, expected) {
  const bin = executable();
  const profile = fs.mkdtempSync(join(tmpdir(), "raynan-chrome-"));
  const child = spawn(
    bin,
    [
      "--headless",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-extensions",
      "--no-proxy-server",
      "--remote-debugging-port=0",
      "--user-data-dir=" + profile,
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true },
  );
  const control = new AbortController();
  const closed = new Promise((resolve) => {
    child.once("error", () => control.abort());
    child.once("close", resolve);
  });
  const timer = setTimeout(() => {
    control.abort();
    child.kill();
  }, 20000);
  try {
    const send = await connect(
      profile,
      child,
      control.signal,
      new URL(url).origin,
    );
    const { product } = await send("Browser.getVersion");
    const { targetId } = await send("Target.createTarget", {
      url: "about:blank",
    });
    const { sessionId } = await send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const call = (method, params) => send(method, params, sessionId);
    await call("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
    const navigation = await call("Page.navigate", { url });
    if (navigation.errorText) throw Error("Navegação local falhou");
    const expression =
      "location.href === " +
      JSON.stringify(url) +
      ' && document.readyState === "complete" && document.body?.checkVisibility({opacityProperty:true,visibilityProperty:true}) && document.body.innerText.includes(' +
      JSON.stringify(expected) +
      ")";
    const deadline = Date.now() + 4000;
    let ok = false;
    do {
      await delay(100, undefined, { signal: control.signal });
      const { result } = await call("Runtime.evaluate", {
        expression,
        returnByValue: true,
      });
      ok = result.value === true;
    } while (!ok && Date.now() < deadline);
    await send("Browser.close");
    return { product, ok };
  } finally {
    await Promise.race([closed, delay(1200, undefined, { ref: false })]);
    clearTimeout(timer);
    control.abort();
    if (child.exitCode === null) child.kill();
    await closed;
    fs.rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  }
}

function state(root) {
  for (const name of [".raynan", ".raynan/state"]) {
    const dir = join(root, name);
    if (
      !fs.lstatSync(dir, { throwIfNoEntry: false }) &&
      name.endsWith("/state")
    )
      fs.mkdirSync(dir, { mode: 0o700 });
    if (!fs.lstatSync(dir).isDirectory())
      throw Error("Diretório de estado inválido");
  }
}

export async function browser(root, args) {
  const profile = JSON.parse(read(root, ".raynan/profile.json"));
  if (
    !["auto", "request"].includes(profile?.browser) ||
    !profile.modules?.includes("browser")
  )
    throw Error("Navegador desativado no perfil");
  const [url, expected] = args;
  if (
    args.length !== 2 ||
    !expected.trim() ||
    !/^http:\/\/127\.0\.0\.1:\d+\//.test(url) ||
    new URL(url).href !== url
  )
    throw Error("Use browser http://127.0.0.1:PORT/ TEXTO");
  state(root);
  const artifact = ".raynan/state/browser-" + randomUUID() + ".json";
  const report = {
    artifact,
    at: new Date().toISOString(),
    ok: false,
    caseHash: createHash("sha256").update(JSON.stringify(args)).digest("hex"),
  };
  try {
    Object.assign(report, await probe(url, expected));
  } finally {
    state(root);
    fs.writeFileSync(join(root, artifact), JSON.stringify(report), {
      flag: "wx",
      mode: 0o600,
    });
  }
  if (!report.ok) throw Error("Texto visível não encontrado. " + artifact);
  return report;
}
