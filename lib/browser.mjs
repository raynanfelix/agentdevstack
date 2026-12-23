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

function perform(origin, url, step, first) {
  if (
    location.origin !== origin ||
    (first && location.href !== url) ||
    document.readyState !== "complete" ||
    !document.body
  )
    return false;
  const [action, target, text] = step;
  const visible = (element) =>
    element?.checkVisibility({
      opacityProperty: true,
      visibilityProperty: true,
    });
  if (action === "expect")
    return visible(document.body) && document.body.innerText.includes(target);
  const matches = document.querySelectorAll(target);
  if (
    matches.length !== 1 ||
    !visible(matches[0]) ||
    matches[0].matches(":disabled")
  )
    return false;
  const element = matches[0];
  if (action === "click") {
    element.click();
    return true;
  }
  if (
    !element.matches(
      "textarea,input:not([type]),input[type=text],input[type=search],input[type=email]",
    ) ||
    element.readOnly
  )
    return false;
  const proto =
    element instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(element, text);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function parseSteps(input) {
  let steps;
  try {
    steps = JSON.parse(input);
  } catch {
    throw Error("JSON de etapas inválido");
  }
  if (
    !Array.isArray(steps) ||
    steps.length > 12 ||
    steps.at(-1)?.[0] !== "expect" ||
    steps.some(
      (s) =>
        !Array.isArray(s) ||
        !["expect", "fill", "click"].includes(s[0]) ||
        s.length !== (s[0] === "fill" ? 3 : 2) ||
        s.some((v) => typeof v !== "string" || !v.trim() || v.length > 1024),
    )
  )
    throw Error("Sequência de etapas inválida, termine com expect");
  return steps;
}

async function probe(url, steps) {
  const bin = executable();
  const profile = fs.mkdtempSync(join(tmpdir(), "agentdevstack-chrome-"));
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
    let completed = 0;
    for (const step of steps) {
      const params = [new URL(url).origin, url, step, completed === 0];
      const expression =
        "(" + perform.toString() + ")(..." + JSON.stringify(params) + ")";
      const deadline = Date.now() + 4000;
      let ok = false;
      do {
        await delay(100, undefined, { signal: control.signal });
        const response = await call("Runtime.evaluate", {
          expression,
          returnByValue: true,
        });
        if (response.exceptionDetails)
          throw Error("Etapa inválida: " + (completed + 1));
        ok = response.result.value === true;
      } while (!ok && Date.now() < deadline);
      if (!ok) break;
      completed++;
    }
    await send("Browser.close");
    return { product, ok: completed === steps.length, steps: completed };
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
  for (const name of [".agentdevstack", ".agentdevstack/state"]) {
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
  const profile = JSON.parse(read(root, ".agentdevstack/profile.json"));
  if (
    !["auto", "request"].includes(profile?.browser) ||
    !profile.modules?.includes("browser")
  )
    throw Error("Navegador desativado no perfil");
  const [url, expected] = args;
  if (
    (args.length !== 2 && !(args.length === 3 && expected === "--steps")) ||
    !expected.trim() ||
    !/^http:\/\/127\.0\.0\.1:\d+\//.test(url) ||
    new URL(url).href !== url
  )
    throw Error("Use browser http://127.0.0.1:PORT/ TEXTO");
  state(root);
  const steps =
    args.length === 3 ? parseSteps(args[2]) : [["expect", expected]];
  const artifact = ".agentdevstack/state/browser-" + randomUUID() + ".json";
  const report = {
    artifact,
    at: new Date().toISOString(),
    ok: false,
    caseHash: createHash("sha256").update(JSON.stringify(args)).digest("hex"),
  };
  try {
    Object.assign(report, await probe(url, steps));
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
