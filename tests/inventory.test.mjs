import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inventory } from "../lib/inventory.mjs";

function fixture(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ads-inventory-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, body] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return root;
}

test("empty setups, dependencies and linked trees do not trigger onboarding", t => {
  const root = fixture(t, {
    "AGENTS.md": "", ".agentdevstack/state/project.ts": "",
    "node_modules/example/index.js": "", "README.md": ""
  });
  fs.symlinkSync(fixture(t, { "package.json": "{}" }), path.join(root, "other"), "junction");
  const report = inventory(root);
  assert.equal(report.existing, false);
  assert.deepEqual(report.findings, []);
  assert.ok(report.limitations.some(note => /link/i.test(note)));
});

test("inventory is stable, reads no script output or secret values, and prioritizes gaps", t => {
  const root = fixture(t, {
    "package.json": JSON.stringify({
      dependencies: { next: "private-value" },
      scripts: { test: "echo no test specified", postinstall: "node -e private-value" },
      workspaces: ["apps/*"]
    }),
    "apps/front/package.json": "{}", "src/app.ts": "",
    ".env": "SECRET=private-value", "tsconfig.json": "{}"
  });
  const report = inventory(root);
  assert.deepEqual(report, inventory(root));
  assert.equal(report.existing, true);
  assert.equal(report.architecture.workspaces, true);
  assert.equal(report.dependencies.direct, 1);
  assert.equal(report.dependencies.manifests, 2);
  assert.ok(!JSON.stringify(report).includes("private-value"));
  const ids = report.findings.map(item => item.id);
  assert.equal(ids.length, new Set(ids).size);
  for (const id of ["env", "tests", "lint", "typecheck", "dependencies"])
    assert.ok(ids.includes(id), id);
  for (const item of report.findings) {
    assert.match(item.scope, /^[\w.-]+$/);
    assert.match(item.risk, /^(low|medium|high)$/);
    assert.ok(item.cost && item.acceptance && item.effort && item.title);
  }
});

test("existing controls are signals only and no scripts are run", t => {
  const root = fixture(t, {
    "package.json": JSON.stringify({
      scripts: { lint: "eslint", typecheck: "tsc", test: "node -e private-value" }
    }),
    "tests/feature.test.ts": "", "package-lock.json": "{}",
    ".env.local": "private-value", ".gitignore": ".env*\n"
  });
  const report = inventory(root);
  assert.equal(report.controls.tests, true);
  assert.ok(!report.findings.some(item => ["env", "tests", "lint", "typecheck", "dependencies"].includes(item.id)));
  assert.ok(report.limitations.length);
});

test("Python and unknown stacks, malformed and oversized manifests are handled conservatively", t => {
  const py = inventory(fixture(t, { "pyproject.toml": "[tool.ruff]", "test_x.py": "" }));
  assert.ok(py.architecture.stacks.includes("Python"));
  assert.equal(py.controls.tests, true);
  assert.equal(py.controls.lint, true);
  const go = inventory(fixture(t, { "go.mod": "", "cmd/main.go": "" }));
  assert.ok(go.architecture.stacks.includes("Go"));
  for (const body of ["{secret", " ".repeat(1024 * 1024)]) {
    const report = inventory(fixture(t, { "package.json": body }));
    assert.ok(report.limitations.some(note => /package\.json/.test(note)));
    assert.ok(!JSON.stringify(report).includes("secret"));
  }
});

test("an ignore rule for .env alone does not cover .env.local; nested locks are separate", t => {
  const root = fixture(t, {
    "package.json": '{"dependencies":{"a":"1"}}',
    ".env.local": "SENSITIVE", ".gitignore": ".env\n",
    "samples/package-lock.json": "{}"
  });
  const report = inventory(root);
  assert.ok(report.findings.some(item => item.id === "env"));
  assert.ok(report.findings.some(item => item.id === "dependencies"));
});

test("refuses a linked project root, and never queues a scope through a link", t => {
  const root = fixture(t, { "app.py": "" });
  const link = path.join(root, "tests");
  fs.symlinkSync(fixture(t, { "app.py": "" }), link, "junction");
  assert.throws(() => inventory(link), /link/i);
  const report = inventory(root);
  assert.ok(!report.findings.some(item => item.scope === "tests"));
  assert.ok(report.limitations.some(note => /escopo/.test(note)));
});
