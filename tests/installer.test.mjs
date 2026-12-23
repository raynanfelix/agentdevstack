import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

function profile(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "raynan home "));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

test("detects clients and removes only registered files", async t => {
  const home = profile(t);
  for (const dir of [".codex", ".claude", ".config/opencode", ".cursor"])
    fs.mkdirSync(path.join(home, dir), { recursive: true });
  for (const dir of [".claude", ".config/opencode"])
    fs.writeFileSync(path.join(home, dir, "settings.json"), "{}");
  const { detect, register } = await import("../lib/register.mjs");
  assert.deepEqual(detect(home, ""), ["Codex", "Claude Code", "OpenCode", "Cursor"]);
  register(home, "install", true);
  const file = path.join(home, ".cursor/skills/setup-raynan/SKILL.md");
  assert.ok(fs.existsSync(file));
  register(home, "remove", true);
  assert.ok(!fs.existsSync(file));
});

test("installer refuses unrelated folders and unknown operations", t => {
  const home = profile(t);
  fs.mkdirSync(path.join(home, "raynan-engineering"));
  const run = action => spawnSync(process.execPath, ["install.cjs", action], {
    env: { ...process.env, USERPROFILE: home, HOME: home }, encoding: "utf8"
  });
  assert.match(run("update").stderr, /Git/);
  assert.match(run("bad").stderr, /install.*update.*uninstall/);
});

test("global shortcuts alone do not imply installed clients", async t => {
  const home = profile(t);
  const { detect, register } = await import("../lib/register.mjs");
  register(home, "install", true);
  assert.ok(!detect(home, "").includes("Claude Code"));
  assert.ok(!detect(home, "").includes("OpenCode"));
});
