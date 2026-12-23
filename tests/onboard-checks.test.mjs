import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { checks } from "../lib/onboard-checks.mjs";

function project(t, files = {}) {
  const root = fs.mkdtempSync(join(tmpdir(), "ads-check-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files))
    fs.writeFileSync(join(root, name), text);
  return root;
}

for (const [manifest, source, body] of [
  ["package.json", "app.js", "throw Error('never run app')"],
  ["requirements.txt", "app.py", "raise RuntimeError('never run app')"],
]) {
  test("checks syntax only, with no writes before approval: " + source, t => {
    if (source === "app.py" &&
        ["python", "python3"].every(bin => spawnSync(bin, ["--version"]).status !== 0))
      return t.skip("Python unavailable");
    const root = project(t, { [manifest]: "{}", [source]: body });
    const preview = checks(root);
    assert.equal(preview.status, "pending");
    assert.ok(preview.command);
    assert.equal(preview.changes.length, 1);
    assert.ok(!fs.existsSync(join(root, ".agentdevstack")));
    const applied = checks(root, true);
    assert.equal(applied.status, "passed");
    assert.deepEqual(applied.changes, preview.changes);
    assert.deepEqual(checks(root, true).changes, []);
    fs.writeFileSync(join(root, source), "DO_NOT_ECHO = (");
    const failed = checks(root, true);
    assert.equal(failed.status, "failed");
    assert.doesNotMatch(JSON.stringify(failed), /DO_NOT_ECHO/);
    const file = join(root, preview.changes[0]);
    const original = fs.readFileSync(file, "utf8");
    fs.writeFileSync(file, original.replaceAll("\n", "\r\n"));
    assert.throws(() => checks(root, true));
    fs.writeFileSync(file, "local edits");
    assert.throws(() => checks(root, true));
    assert.equal(fs.readFileSync(file, "utf8"), "local edits");
  });
}

test("does not run project scripts or report them as passed", t => {
  const script = "node -e \"require('fs').writeFileSync('ran', 'yes')\"";
  const root = project(t, {
    "package.json": JSON.stringify({ scripts: { test: script } }),
  });
  assert.equal(checks(root).status, "pending");
  const result = checks(root, true);
  assert.equal(result.status, "passed");
  assert.deepEqual(result.command, ["internal", "node-manifest"]);
  assert.match(result.guidance, /package\.json/);
  assert.match(result.guidance, /scripts/i);
  assert.deepEqual(fs.readdirSync(root), ["package.json"]);
});

test("reject directory links to output or project root", t => {
  const root = project(t, { "package.json": "{}" });
  const other = project(t);
  fs.symlinkSync(other, join(root, ".agentdevstack"), "junction");
  assert.throws(() => checks(root, true));
  assert.throws(() => checks(join(root, ".agentdevstack"), true));
  assert.deepEqual(fs.readdirSync(other), []);
});

test("keeps a project without a baseline or Node manifest pending", t => {
  const result = checks(project(t), true);
  assert.equal(result.status, "pending");
  assert.equal(result.command, null);
});

test("invalid Node manifests are reported without leaking source or writing files", t => {
  for (const body of ["{SECRET", "null", "[]", '{"dependencies":[]}', '{"devDependencies":{"x":true}}']) {
    const root = project(t, { "package.json": body });
    const preview = checks(root);
    assert.equal(preview.status, "pending");
    assert.match(preview.guidance, /package\.json/);
    assert.equal(checks(root, true).status, "failed");
    assert.doesNotMatch(JSON.stringify(preview), /SECRET/);
    assert.deepEqual(fs.readdirSync(root), ["package.json"]);
  }
});

test("validates npm lock syntax and only compares root declarations for v2/3", t => {
  const manifest = {
    scripts: { test: "never run this" },
    dependencies: { foo: "^1" },
    devDependencies: { bar: "1.1.1" },
  };
  const root = project(t, { "package.json": JSON.stringify(manifest) });
  const run = body => {
    fs.writeFileSync(join(root, "package-lock.json"), body);
    return checks(root, true);
  };
  const invalid = run("{SECRET");
  assert.equal(invalid.status, "failed");
  assert.match(invalid.guidance, /package-lock\.json/);
  assert.doesNotMatch(JSON.stringify(invalid), /SECRET/);
  for (const lockfileVersion of [2, 3]) {
    const verify = fields => run(JSON.stringify({ lockfileVersion, packages: {
      "": fields, "node_modules/foo": { version: "1.5.6" },
    } }));
    assert.equal(verify(manifest).status, "passed");
    assert.equal(verify({ ...manifest, dependencies: { foo: "^2" } }).status, "failed");
    assert.equal(verify({ ...manifest, devDependencies: {} }).status, "failed");
    assert.equal(verify({ ...manifest, dependencies: { foo: "^1", extra: "3" } }).status, "failed");
  }
  for (const body of ['{"lockfileVersion":1}', '{"lockfileVersion":3,"packages":{}}']) {
    const unsupported = run(body);
    assert.equal(unsupported.status, "passed");
    assert.match(unsupported.guidance, /sem compara/i);
  }
});

test("retest uses only the existing approved template after project changes", t => {
  const root = project(t, { "package.json": "{}", "index.js": "const x = 1" });
  const { command } = checks(root, true);
  fs.mkdirSync(join(root, "tests"));
  assert.deepEqual(checks(root).command, ["internal", "node-manifest"]);
  assert.deepEqual(checks(root, true, command).command, command);
  fs.writeFileSync(join(root, "index.js"), "const x = (");
  assert.equal(checks(root, true, command).status, "failed");
  assert.throws(() => checks(root, true, ["node", "index.js"]));
  assert.throws(() => checks(root, true, ["other", command[1]]));
  fs.writeFileSync(join(root, command[1]), "local edits");
  assert.throws(() => checks(root, true, command));
  fs.unlinkSync(join(root, command[1]));
  assert.throws(() => checks(root, true, command));
});
