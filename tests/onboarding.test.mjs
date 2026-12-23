import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

function fixture(t, git = true) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "onboard-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL("../agentdevstack.mjs", import.meta.url));
  const run = (...args) => JSON.parse(execFileSync(process.execPath, [cli, ...args],
    { cwd, stdio: "pipe", timeout: 30000 }));
  const write = (file, text) => fs.writeFileSync(path.join(cwd, file), text);
  const exists = file => fs.existsSync(path.join(cwd, file));
  if (git) execFileSync("git", ["init", "-q"], { cwd });
  return { run, write, exists, cwd };
}

test("existing complete project gets a plan, never runs lifecycle scripts, and queues once", t => {
  const { run, write, exists } = fixture(t);
  write("package.json", JSON.stringify({scripts:{postinstall:"node evil.js"}}));
  write("evil.js", "require('fs').writeFileSync('ran','x')");
  run("setup", "complete");
  assert.ok(!exists(".agentdevstack"));
  run("setup", "professional", "--apply");
  assert.throws(() => run("onboard", "plan"));
  const result = run("setup", "complete", "--apply");
  const plan = result.onboarding;
  assert.equal(plan.status, "awaiting-approval");
  assert.ok(plan.findings.length);
  assert.ok(!exists(".agentdevstack/baseline.mjs"));
  assert.deepEqual(run("queue", "list"), []);
  write("extra.js", "const example = true");
  assert.throws(() => run("onboard", "apply", plan.id));
  const next = run("onboard", "plan");
  const report = run("onboard", "apply", next.id);
  assert.equal(report.check.status, "passed");
  assert.ok(exists(".agentdevstack/baseline.mjs"));
  assert.equal(report.ready, false);
  const tasks = run("queue", "list");
  assert.equal(tasks.length, next.findings.length);
  run("onboard", "apply", next.id);
  run("update", "--apply");
  assert.deepEqual(run("queue", "list"), tasks);
  assert.ok(!exists("ran"));
  assert.ok(exists(".agentdevstack/state/onboarding/report.json"));
  assert.throws(() => run("onboard", "check"));
});

test("no automatic work for empty projects, no green report without Git", t => {
  const {run, write} = fixture(t, false);
  run("setup", "complete", "--apply");
  assert.deepEqual(run("update", "--apply"), []);
  write("package.json", "{}");
  write("index.js", "const invalid = ;");
  const plan = run("onboard", "plan");
  const report = run("onboard", "apply", plan.id);
  assert.equal(report.check.status, "failed");
  assert.equal(report.ready, false);
  assert.equal(report.gate, null);
});

test("edited plans and approvals cannot remove work, revised files need retest", t => {
  const {run, write} = fixture(t);
  write("package.json", "{}");
  write("index.js", "let x = 1");
  const plan = run("setup", "complete", "--apply").onboarding;
  const folder = ".agentdevstack/state/onboarding/";
  write(folder + "plan.json", JSON.stringify({...plan, findings: []}));
  assert.throws(() => run("onboard", "apply", plan.id));
  run("onboard", "plan");
  run("onboard", "apply", plan.id);
  write("index.js", "let x = 2");
  assert.equal(run("onboard", "report").stale, true);
  assert.equal(run("onboard", "retest").stale, false);
  write(folder + "approved.json", JSON.stringify({plan,check:{status:"passed"}}));
  assert.throws(() => run("onboard", "check"), /integridade/);
});

test("fresh project removal leaves no state or ignore file", t => {
  const {run, exists} = fixture(t);
  run("setup", "complete", "--apply");
  run("remove", "--apply");
  assert.equal(exists(".agentdevstack/state"), false);
  assert.equal(exists(".gitignore"), false);
});

test("a new approval reopens completed work for recurring gaps", t => {
  const {run,write} = fixture(t);
  write("package.json", "{}");
  write("index.js", "let x = 1");
  const plan = run("setup", "complete", "--apply").onboarding;
  run("onboard", "apply", plan.id);
  const [first] = run("queue", "wave", "1");
  run("queue", "done", first.id, "old evidence");
  write("index.js", "let x = 3");
  const next = run("onboard", "plan");
  const report = run("onboard", "apply", next.id);
  assert.ok(report.work.every(w => !w.evidence));
});

test("ready requires the current independent review and falls back on drift", t => {
  const {run,write,exists} = fixture(t);
  write("package.json", JSON.stringify({scripts:{test:"node --test",lint:"node --check index.js"}}));
  write("index.js", "module.exports = 1");
  write("ARCHITECTURE.md", "Example");
  write("SECURITY.md", "Policy");
  const {onboarding} = run("setup","complete","--apply");
  assert.deepEqual(onboarding.findings, []);
  assert.equal(run("onboard","apply",onboarding.id).ready, false);
  const proof = (action,actor) => {
    const name = ".agentdevstack/state/" + action + ".json";
    write(name, JSON.stringify({...run("gate","snapshot"),action,args:[actor],
      result:"pass", details:"Synthetic fixture for verification state transitions"}));
    run("gate",action,actor,name);
  };
  proof("verify","developer");
  assert.throws(() => run("onboard","check"));
  assert.throws(() => proof("review","developer"));
  proof("review","peer");
  assert.equal(run("onboard","check").ready, true);
  write("index.js","module.exports = 2");
  assert.throws(() => run("onboard","check"));
  assert.ok(exists(".agentdevstack/state/onboarding/report.md"));
});

test("only approved local environment protection changes ignore rules and preserves user content", t => {
  const {run, exists, write, cwd} = fixture(t);
  write("package.json","{}");
  write(".gitignore","custom-output/\n");
  write(".env","PRIVATE_EXAMPLE=never-export");
  const plan = run("setup","complete","--apply").onboarding;
  const ignore = () => fs.readFileSync(path.join(cwd,".gitignore"),"utf8");
  assert.equal(plan.protectEnv, true);
  assert.ok(!JSON.stringify(plan).includes("never-export"));
  assert.ok(!ignore().includes("/.env"));
  const report = run("onboard","apply",plan.id);
  assert.equal(report.current.envIgnore, true);
  assert.ok(ignore().includes("custom-output/"));
  assert.ok(exists(".env"));
  assert.ok(!JSON.stringify(report).includes("never-export"));
  execFileSync("git",["add","-f",".env"],{cwd});
  const tracked = run("onboard","report");
  assert.ok(tracked.blockers.some(reason => reason.includes(".env")));
});


test("a concurrent source edit cannot inherit the verification of earlier bytes", async t => {
  const {run,write,cwd} = fixture(t);
  write("package.json", '{"scripts":{"test":"node --test"}}');
  write("index.js", "let x = 1");
  const plan = run("setup","complete","--apply").onboarding;
  run("onboard","apply",plan.id);
  const {onboard} = await import("../lib/onboarding.mjs");
  const original = fs.readFileSync;
  let edited = false;
  t.mock.method(fs,"readFileSync",function(file,...args) {
    const data = original.call(this,file,...args);
    if (!edited && file === path.join(cwd,"package.json")) {
      edited = true;
      write("index.js","let x = 2");
    }
    return data;
  });
  assert.throws(() => onboard(cwd, ["retest"]), /concorrente/);
  assert.equal(edited,true);
  assert.equal(run("onboard","report").stale,true);
});
