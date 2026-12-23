import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { gate } from "../lib/gate.mjs";

function project(t) {
  const root = mkdtempSync(join(tmpdir(), "gate-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  const write = (name, data) => writeFileSync(join(root, name), data);
  write(".gitignore", ".agentdevstack/state/\n*.log\n");
  const run = (...args) => gate(root, args);
  const record = (action, ...args) => {
    write(
      action + ".log",
      JSON.stringify({
        ...run("snapshot"),
        action,
        args,
        result: action === "finding" ? "fail" : "pass",
        details: "unit and regression results attached",
      }),
    );
    return run(action, ...args, action + ".log");
  };
  return { root, write, run, record };
}

test("blocks absent proof, self-review, stale proof and subsequent dirty edits", (t) => {
  const { write, run, record } = project(t);
  assert.throws(() => run("check"));
  record("verify", "dev");
  assert.throws(() => record("review", "DEV"));
  assert.throws(() => run("review", "peer", "review.log"));
  record("review", "peer");
  assert.equal(run("check").ok, true);
  write("src", "1");
  assert.throws(() => run("check"));
  assert.throws(() => run("verify", "dev", "verify.log"));
  record("verify", "dev");
  assert.throws(() => run("review", "peer", "review.log"));
  record("review", "peer");
  write("src", "2");
  assert.throws(() => run("check"));
});

for (const severity of ["high", "critical"])
  test(severity + " requires fix and revalidation", (t) => {
    const { write, run, record } = project(t);
    record("verify", "dev");
    record("finding", "F1", severity);
    assert.throws(() => record("resolve", "F1", "peer"));
    write("fix", "patched");
    assert.throws(() => record("resolve", "F1", "peer"));
    record("verify", "dev");
    assert.throws(() => run("check"));
    record("resolve", "F1", "peer");
    assert.throws(() => run("review", "peer", "review.log"));
    record("review", "peer");
    assert.equal(run("check").ok, true);
  });

test("refuses redirected state", (t) => {
  const { root, run } = project(t);
  symlinkSync(tmpdir(), join(root, ".agentdevstack"), "junction");
  assert.throws(() => run("snapshot"), /link/);
});

test("staging alone cannot resolve a finding", (t) => {
  const { root, write, record } = project(t);
  write("src", "broken");
  record("finding", "F1", "critical");
  execFileSync("git", ["add", "src"], { cwd: root });
  record("verify", "dev");
  assert.throws(() => record("resolve", "F1", "peer"), /sem alteração/);
});

test("reverting a resolved finding blocks approval despite a different index", (t) => {
  const { root, write, record, run } = project(t);
  write("src", "broken");
  record("finding", "F1", "critical");
  write("src", "fixed");
  record("verify", "dev");
  record("resolve", "F1", "peer");
  record("review", "peer");
  assert.equal(run("check").ok, true);
  execFileSync("git", ["add", "src"], { cwd: root });
  write("src", "broken");
  record("verify", "dev");
  assert.throws(() => record("review", "peer"), /reprovada/);
  assert.throws(() => run("check"));
});

test("check requires intact archived reports even when input logs are reused", (t) => {
  const { write, record, run } = project(t);
  const { sha256 } = record("verify", "dev");
  record("review", "peer");
  write("verify.log", "overwritten");
  assert.equal(run("check").ok, true);
  write(".agentdevstack/state/" + sha256 + ".json", "tampered");
  assert.throws(() => run("check"), /arquivada/);
});

test("review packet only identifies verified current tree and includes outstanding findings", (t) => {
  const { run, record, write } = project(t);
  assert.equal(run("status").verified, false);
  record("verify", "dev");
  const status = run("status");
  assert.equal(status.author, "dev");
  assert.equal(status.verified, true);
  assert.equal(status.reviewed, false);
  record("review", "another");
  assert.equal(run("status").reviewed, true);
  write("change", "x");
  assert.equal(run("status").verified, false);
  record("finding", "C1", "critical");
  assert.deepEqual(run("status").open, [{ id: "c1", severity: "critical" }]);
});
