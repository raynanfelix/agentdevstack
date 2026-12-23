import crypto from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { install, doctor } from "../lib/setup.mjs";

function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agentdevstack-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
  const write = (name, data) => fs.writeFileSync(path.join(root, name), data);
  return { root, read, write };
}
test("preview, repeat, change mode, retain human changes and uninstall", (t) => {
  const { root, read, write } = project(t);
  const original = "Regra prévia\r\n";
  write("AGENTS.md", original);
  install(root, "complete", false);
  assert.deepEqual(fs.readdirSync(root), ["AGENTS.md"]);
  install(root, "complete", true);
  const first = read("AGENTS.md");
  assert.ok(first.includes(original));
  assert.deepEqual(install(root, "complete", true), []);
  write("AGENTS.md", first + "Novo texto");
  install(root, "essential", true);
  assert.equal(JSON.parse(read(".agentdevstack/profile.json")).mode, "essential");
  install(root, "remove", true);
  assert.equal(read("AGENTS.md"), original + "Novo texto");
  assert.ok(!fs.existsSync(path.join(root, "CLAUDE.md")));
});
test("manual edits to managed content fail closed before any write", (t) => {
  const { root, read, write } = project(t);
  install(root, "professional", true);
  const before = read("AGENTS.md");
  write(".agentdevstack/profile.json", "{}");
  assert.throws(() => install(root, "complete", true));
  assert.equal(read("AGENTS.md"), before);
  assert.equal(read(".agentdevstack/profile.json"), "{}");
});
test("unsafe links and unknown modes rejected", (t) => {
  const { root } = project(t);
  assert.throws(() => install(root, "typo", true));
  fs.symlinkSync(project(t).root, path.join(root, ".agentdevstack"), "junction");
  assert.throws(() => install(root, "complete", true));
});
test("diagnosis reads script names without performing install", (t) => {
  const { root, write } = project(t);
  write("package.json", JSON.stringify({ scripts: { test: "no" } }));
  assert.ok(doctor(root).missing.includes("lint"));
  assert.ok(!doctor(root).missing.includes("test"));
  assert.equal(fs.readdirSync(root).length, 1);
});
test("never strip a human prefix on manifest tampering", (t) => {
  const { root, write, read } = project(t);
  install(root, "complete", true);
  const data = JSON.parse(read(".agentdevstack/managed.json"));
  write("AGENTS.md", "real");
  data.files["AGENTS.md"] = {
    length: 4,
    hash: crypto.hash("sha256", "real"),
    created: true,
  };
  write(".agentdevstack/managed.json", JSON.stringify(data));
  assert.throws(() => install(root, "remove", true));
  assert.equal(read("AGENTS.md"), "real");
});
test("removal protects state after CRLF checkout", (t) => {
  const { root, write, read } = project(t);
  install(root, "complete", true);
  fs.mkdirSync(path.join(root, ".agentdevstack/state"));
  write(".agentdevstack/state/queue.json", "[]");
  write("AGENTS.md", read("AGENTS.md").replaceAll("\n", "\r\n"));
  install(root, "remove", true);
  assert.match(read(".gitignore"), /state/);
  install(root, "complete", true);
  assert.equal(read(".agentdevstack/state/queue.json"), "[]");
});

test("preserve UTF-8 BOM and first ignore rule through install and removal", (t) => {
  const { root, write, read } = project(t);
  const old = "\uFEFFprivate/\r\n";
  write(".gitignore", old);
  install(root, "complete", true);
  assert.ok(read(".gitignore").startsWith("\uFEFF"));
  assert.ok(read(".gitignore").endsWith("\nprivate/\r\n"));
  install(root, "remove", true);
  assert.equal(read(".gitignore"), old);
});
test("doctor distinguishes a locally configured tool from a direct CI step", (t) => {
  const { root, write } = project(t);
  write(
    "package.json",
    JSON.stringify({
      devDependencies: { knip: "1" },
      scripts: { test: "vitest" },
    }),
  );
  fs.mkdirSync(path.join(root, ".github/workflows"), { recursive: true });
  write(".github/workflows/verify.yml", "steps:\n  - run: npm test\n");
  assert.deepEqual(doctor(root).ciHints, ["knip"]);
  write(".github/workflows/verify.yml", "steps:\n  - run: npx knip\n");
  assert.deepEqual(doctor(root).ciHints, []);
});
