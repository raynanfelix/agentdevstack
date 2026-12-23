#!/usr/bin/env node
import { doctor, install, read } from "./lib/setup.mjs";
import { detect, register } from "./lib/register.mjs";
import { homedir } from "node:os";
import { queue } from "./lib/queue.mjs";
import { verifyScripts } from "./lib/run.mjs";
import { gate } from "./lib/gate.mjs";

async function main([cmd, ...args]) {
  const root = process.cwd();
  if (cmd === "onboard") {
    const { onboard } = await import("./lib/onboarding.mjs");
    const result = onboard(root, args);
    if (args[0] === "check" && !result.ready) process.exitCode = 2;
    return result;
  }
  if (cmd === "monitor") {
    const status = await (
      await import("./lib/monitor.mjs")
    ).monitor(root, args);
    if (status.reason !== "complete") process.exitCode = 2;
    return status;
  }
  if (cmd === "watch") {
    const status = await (await import("./lib/watch.mjs")).watch(root, args);
    if (status.reason !== "complete") process.exitCode = 2;
    return status;
  }
  if (cmd === "dispatch") {
    const result = await (
      await import("./lib/dispatch.mjs")
    ).dispatch(root, args);
    if (result.some((x) => x.status === "blocked")) process.exitCode = 2;
    return result;
  }
  if (cmd === "bootstrap")
    return (await import("./lib/bootstrap.mjs")).bootstrap(root, args);
  if (cmd === "browser")
    return (await import("./lib/browser.mjs")).browser(root, args);
  if (cmd === "inspect")
    return (await import("./lib/inspect.mjs")).inspect(root, args);
  if (cmd === "clients") return { detected: detect(homedir()) };
  if (
    cmd === "register" &&
    args.length <= 2 &&
    (!args[1] || args[1] === "--apply")
  )
    return register(homedir(), args[0], args[1] === "--apply");
  if (cmd === "run") return verifyScripts(root, args);
  if (cmd === "gate") return gate(root, args);
  if (cmd === "queue") return queue(root, args);
  if (cmd === "doctor") {
    const result = doctor(root);
    if (!args.includes("--skills")) delete result.skillNames;
    return result;
  }
  if (!["setup", "update", "remove"].includes(cmd))
    throw Error(
      "doctor [--skills] | setup MODE [key=value ...] | update | remove [--apply] | queue | gate | dispatch | watch | monitor | inspect | browser | run | register | bootstrap | onboard",
    );
  const apply = args.at(-1) === "--apply";
  if (apply) args.pop();
  if (cmd === "remove" && args.length) throw Error("remove [--apply]");
  const old =
    cmd === "remove"
      ? null
      : JSON.parse(read(root, ".agentdevstack/profile.json") ?? "null");
  const mode =
    cmd === "setup" ? args.shift() : cmd === "remove" ? "remove" : old?.mode;
  if (!mode || (mode === "remove" && cmd !== "remove"))
    throw Error("Use setup essential|professional|complete|custom");
  const options = { ...old };
  if (old?.mode !== "custom") delete options.modules;
  for (const pair of args) {
    const [key, value, extra] = pair.split("=");
    if (
      extra !== undefined ||
      !value ||
      ![
        "modules",
        "budget",
        "autonomy",
        "language",
        "communication",
        "agents",
        "browser",
        "product",
        "experience",
      ].includes(key)
    )
      throw Error("Opção inválida: " + key);
    options[key] = key === "modules" ? value.split(",") : value;
  }
  const changes = install(root, mode, apply, options);
  if (apply && mode === "complete") {
    const { onboard } = await import("./lib/onboarding.mjs");
    try {
      const onboarding = onboard(root, ["start"]);
      if (onboarding) return { changes, onboarding };
    } catch (error) {
      process.exitCode = 2;
      return { changes, setupApplied: true, onboarding: { status: "blocked", reason: error.message } };
    }
  }
  return changes;
}
try {
  const args = process.argv.slice(2);
  if (!args.length || ["guide", "help", "-h", "--help"].includes(args[0])) {
    const { guide, help } = await import("./lib/guide.mjs");
    if (args[0] === "guide" && args.length === 1) await guide(process.cwd(), main);
    else console.log(help);
  } else {
    console.log(JSON.stringify(await main(args), null, 2));
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
