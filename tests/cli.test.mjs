import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
test("CLI preserves settings on update, supports custom and diagnoses without shell execution", (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "cli-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [fileURLToPath(new URL("../agentdevstack.mjs", import.meta.url)), ...args],
        { cwd, stdio: "pipe" },
      ),
    );
  run("setup", "custom", "modules=agents,design", "budget=economic", "--apply");
  assert.deepEqual(run("doctor").profile.modules, ["core", "agents", "design"]);
  assert.deepEqual(run("update", "--apply"), []);
  run("setup", "complete", "--apply");
  assert.equal(run("doctor").profile.budget, "economic");
  assert.throws(() => run("setup", "complete", "budget=typo", "--apply"));
  assert.ok(run("doctor").profile.modules.includes("browser"));
  run("queue", "list");
  assert.throws(() => run("gate", "check"));
});
test("portable launchers preserve unowned home files", async (t) => {
  const { register } = await import("../lib/register.mjs");
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "home-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  assert.ok(register(home, "install", true).length >= 7);
  assert.deepEqual(register(home, "install", true), []);
  const reviewer = fs.readFileSync(
    path.join(home, ".config/opencode/commands/agentdevstack-pr.md"),
    "utf8",
  );
  assert.match(reviewer, /^subagent: true$/m);
  assert.match(reviewer, /^agent: plan$/m);
  const command = path.join(home, ".config/opencode/commands/agentdevstack.md");
  fs.writeFileSync(command, "minha regra");
  assert.throws(() => register(home, "remove", true));
  assert.equal(fs.readFileSync(command, "utf8"), "minha regra");
});
test("run verifies a named npm script, refuses a failing or changing result", (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "runner-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd });
  const run = (...args) =>
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL("../agentdevstack.mjs", import.meta.url)), ...args],
      { cwd, stdio: "pipe" },
    );
  fs.writeFileSync(
    path.join(cwd, "package.json"),
    JSON.stringify({
      scripts: {
        test: "node -v",
        bad: 'node -e "process.exit(1)"',
        change: "node write.cjs",
      },
    }),
  );
  fs.writeFileSync(
    path.join(cwd, "write.cjs"),
    "require('node:fs').writeFileSync('new','changed')",
  );
  run("setup", "essential", "--apply");
  assert.throws(() => run("run", "dev", "unknown"));
  assert.throws(() => run("run", "dev", "bad"));
  assert.throws(() => run("run", "dev", "change"));
  run("run", "dev", "test");
  const records = fs
    .readFileSync(path.join(cwd, ".agentdevstack/state/gate.jsonl"), "utf8")
    .trim()
    .split("\n")
    .filter((row) => JSON.parse(row).action !== "invalidate");
  assert.equal(records.length, 1);
  assert.equal(JSON.parse(records[0]).action, "verify");
  assert.throws(() => run("gate", "check"));
});
