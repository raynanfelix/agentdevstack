import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { bootstrap } from "../lib/bootstrap.mjs";

function fixture(t, files) {
  const root = fs.mkdtempSync(join(tmpdir(), "agentdevstack-baseline-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files))
    fs.writeFileSync(join(root, name), text);
  return root;
}

for (const [manifest, body, source, valid, runner] of [
  ["package.json", "{}", "app.js", "const x = 1", process.execPath],
  ["pyproject.toml", "[project]", "app.py", "x = 1", "python"],
])
  test("controle executável em " + manifest, (t) => {
    const root = fixture(t, { [manifest]: body, [source]: valid });
    const preview = bootstrap(root, []);
    assert.equal(preview.changes.length, 1);
    assert.equal(fs.readdirSync(root).length, 2);
    assert.deepEqual(bootstrap(root, ["--apply"]).changes, preview.changes);
    assert.deepEqual(bootstrap(root, []).changes, []);
    assert.equal(fs.readFileSync(join(root, manifest), "utf8"), body);
    const check = () =>
      spawnSync(runner, preview.command.slice(1), {
        cwd: root,
        encoding: "utf8",
      });
    if (runner === "python" && spawnSync(runner, ["--version"]).status !== 0)
      return t.skip("Python ausente");
    const result = check();
    assert.equal(result.status, 0, result.stderr + result.stdout);
    fs.writeFileSync(join(root, source), "x = (");
    assert.equal(check().status, 1);
    fs.writeFileSync(join(root, source), valid + "  ");
    assert.equal(check().status, 1);
    fs.writeFileSync(join(root, preview.changes[0]), "local");
    assert.throws(() => bootstrap(root, ["--apply"]));
    assert.equal(
      fs.readFileSync(join(root, preview.changes[0]), "utf8"),
      "local",
    );
  });

test("sem escrita em projetos ambíguos ou já equipados", (t) => {
  for (const files of [
    {},
    { "package.json": "{}", "requirements.txt": "" },
    { "package.json": '{"scripts":{"test":"vitest"}}' },
    { "pyproject.toml": "[tool.ruff]" },
  ]) {
    const root = fixture(t, files);
    const result = bootstrap(root, ["--apply"]);
    assert.deepEqual(result.changes, []);
    assert.ok(result.guidance);
    assert.deepEqual(fs.readdirSync(root).sort(), Object.keys(files).sort());
    assert.throws(() => bootstrap(root, ["--force"]));
  }
});
test("recusa saída por diretório vinculado", (t) => {
  const root = fixture(t, { "requirements.txt": "" });
  const outside = fixture(t, {});
  fs.symlinkSync(outside, join(root, ".agentdevstack"), "junction");
  assert.throws(() => bootstrap(root, ["--apply"]));
  assert.deepEqual(fs.readdirSync(outside), []);
});
