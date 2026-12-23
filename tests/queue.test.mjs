import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { queue } from "../lib/queue.mjs";

function fixture(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "ray-queue-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...args) => queue(root, args);
  const add = (id, path, ...deps) =>
    run("add", id, "fix", path, "debug", "medium", "tests pass", ...deps);
  return { root, run, add };
}

test("waves reserve slots and exclude overlapping trees and unmet dependencies", (t) => {
  const { run, add } = fixture(t);
  add("a", "src,tests");
  add("b", "TESTS/file");
  add("c", "docs", "a");
  add("d", "src2");
  const wave = (n) => run("wave", n).map((task) => task.id);
  assert.deepEqual(wave("1"), ["a"]);
  assert.deepEqual(wave("1"), []);
  assert.deepEqual(wave("4"), ["d"]);
  assert.throws(() => run("done", "a", " "));
  assert.throws(() => run("done", "c", "ok"));
  run("done", "a", "node --test passed");
  assert.deepEqual(wave("4"), ["b", "c"]);
});

test("interruption retains checkpoint and blocked tasks need explicit release", (t) => {
  const { run, add } = fixture(t);
  add("a", "src");
  run("wave");
  run("checkpoint", "a", "review tests");
  assert.equal(run("resume", "a").checkpoint, "review tests");
  run("block", "a", "offline");
  assert.deepEqual(run("wave"), []);
  assert.equal(run("resume", "a").status, "pending");
  assert.equal(run("wave")[0].checkpoint, "review tests");
});

test("invalid delegation cannot change state", (t) => {
  const { run, add } = fixture(t);
  add("a", "src");
  for (const args of [
    ["a", "lib"],
    ["b", "../src"],
    ["b", "C:/"],
    ["b", "src", "missing"],
  ])
    assert.throws(() => add(...args));
  assert.throws(() => run("wave", "0"));
  assert.throws(() => run("add", "b", "fix"));
  assert.equal(run("list").length, 1);
});

test("rejects redirected state", (t) => {
  const { root, run } = fixture(t);
  fs.symlinkSync(root, join(root, ".agentdevstack"), "junction");
  assert.throws(() => run("list"), /diretório/);
});

test("invalid risk cannot enter the queue", (t) => {
  const { run } = fixture(t);
  assert.throws(
    () => run("add", "bad", "fix", "src", "debug", "typo", "pass"),
    /Risco/,
  );
  for (const risk of ["low", "medium", "high", "critical"])
    assert.equal(
      run("add", risk, "fix", "src", "debug", risk, "pass").risk,
      risk,
    );
  assert.equal(run("list").length, 4);
});

for (const status of ["pending", "running", "blocked"]) {
  test("redirected scope cannot be delegated from " + status, (t) => {
    const { root, run, add } = fixture(t);
    add("a", "src/api");
    if (status !== "pending") run("wave");
    if (status === "blocked") run("block", "a", "review");
    fs.symlinkSync(root, join(root, "src"), "junction");
    assert.throws(
      () => (status === "pending" ? run("wave") : run("resume", "a")),
      /Link/,
    );
    assert.equal(run("list")[0].status, status);
  });
}
