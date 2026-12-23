import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { queue } from "../lib/queue.mjs";
import { install } from "../lib/setup.mjs";
import { dispatch, selectModel, decode } from "../lib/dispatch.mjs";

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "dispatch-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  install(root, "complete", true);
  const q = (...args) => queue(root, args);
  for (const id of ["a", "b", "c"])
    q(
      "add",
      id,
      "Escrever exemplo " + id,
      id + ".md",
      "writing-plans",
      "low",
      "Exemplo válido",
      ...(id === "c" ? ["a"] : []),
    );
  return { q, root };
}
const model = "opencode/example-free";
test("two parallel child processes, durable output, approval then dependent wave", async (t) => {
  const { root, q } = fixture(t);
  const child = path.join(root, "fixture.cjs");
  fs.writeFileSync(
    child,
    `let data='';process.stdin.on('data',x=>data+=x).on('end',()=>console.log(JSON.stringify({type:'text',part:{text:JSON.parse(data).task.goal}})))`,
  );
  const adapter = { models: [model], bin: process.execPath, prefix: [child] };
  const results = await dispatch(root, ["opencode", "2", "--send"], adapter);
  assert.equal(results.length, 2);
  assert.ok(results.every((x) => x.status === "review"));
  assert.equal(q("list")[2].status, "pending");
  assert.equal(
    fs.readFileSync(path.join(root, results[0].artifact), "utf8"),
    "Escrever exemplo a",
  );
  q("done", "a", "verified");
  assert.equal((await dispatch(root, ["native", "2"]))[0].task.id, "c");
});
test("quota blocks wave, no automatic reruns, cannot dispatch without consent", async (t) => {
  const { root, q } = fixture(t);
  await assert.rejects(dispatch(root, ["opencode", "1"]));
  assert.equal(q("list")[0].status, "pending");
  const child = path.join(root, "error.cjs");
  fs.writeFileSync(
    child,
    `process.stdin.resume();console.log(JSON.stringify({type:'error',error:{status:429,type:'provider.free-limit'}}));process.exitCode=1`,
  );
  const results = await dispatch(root, ["opencode", "1", "--send"], {
    models: [model],
    bin: process.execPath,
    prefix: [child],
  });
  assert.equal(results[0].status, "blocked");
  assert.match(q("list")[0].reason, /429/);
  assert.equal(q("list")[1].status, "pending");
});
test("free catalogue only, no silent downgrade, reject incomplete output", () => {
  assert.equal(
    selectModel(["opencode/a", "opencode/b-free"], null),
    "opencode/b-free",
  );
  assert.throws(() => selectModel([model], "opencode/paid"));
  assert.throws(() => decode('{"type":"step_start"}', 0));
  assert.throws(() => decode('{"type":"text","part":{"text":"partial"}}', 1));
});
test("disabled agents cannot reserve work", async (t) => {
  const { root, q } = fixture(t);
  install(root, "complete", true, { agents: "off" });
  await assert.rejects(dispatch(root, ["native", "1"]));
  assert.equal(q("list")[0].status, "pending");
});

for (const fail of [false, true])
  test(
    "late worker cannot overwrite reassigned reservation " + fail,
    async (t) => {
      const { root, q } = fixture(t);
      const child = path.join(root, "late.cjs");
      fs.writeFileSync(
        child,
        "process.stdin.resume();console.log(JSON.stringify({type:'text',part:{text:'late'}}));process.exitCode=" +
          Number(fail),
      );
      const pending = dispatch(root, ["opencode", "1", "--send"], {
        models: [model],
        bin: process.execPath,
        prefix: [child],
      });
      q("block", "a", "handoff");
      q("resume", "a");
      q("wave", "1");
      q("checkpoint", "a", "new");
      await pending;
      assert.equal(q("list")[0].status, "running");
      assert.equal(q("list")[0].checkpoint, "new");
    },
  );
