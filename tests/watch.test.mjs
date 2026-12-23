import test from "node:test";
import assert from "node:assert/strict";
import { watch } from "../lib/watch.mjs";
import { queue } from "../lib/queue.mjs";
import { install } from "../lib/setup.mjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "watch-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  install(root, "complete", true);
  const q = (...args) => queue(root, args);
  q("add", "one", "Document", "one", "writing-plans", "low", "check");
  q("add", "two", "Explain", "two", "writing-plans", "low", "check", "one");
  return { root, q };
}
test("watch waits for review and advances dependencies only after acknowledgment", async (t) => {
  const { root, q } = project(t);
  const results = await watch(root, ["1", "1", "--send"], {
    launch: async () => q("wave", "1"),
    pause: async () =>
      q("done", q("list").find((x) => x.status === "running").id, "verified"),
  });
  assert.equal(results.reason, "complete");
  assert.equal(results.dispatched, 2);
});
test("watch stops at blocked tasks, rejects new missions and implicit consent", async (t) => {
  const { root, q } = project(t);
  await assert.rejects(watch(root, ["1", "1"]));
  const args = ["1", "1", "--send"];
  const result = await watch(root, args, {
    launch: async () => {
      q("wave", "1");
      q("block", "one", "429");
      return [{ status: "blocked" }];
    },
  });
  assert.equal(result.reason, "blocked");
  q("resume", "one");
  const changed = await watch(root, args, {
    launch: async () => q("wave", "1"),
    pause: async () => q("add", "new", "New", "other", "test", "low", "check"),
  });
  assert.equal(changed.reason, "queue-changed");
  assert.equal(q("list")[2].status, "pending");
});

test("changing profile before reservation cancels authorization", async (t) => {
  const { root, q } = project(t);
  await assert.rejects(
    watch(root, ["1", "1", "--send"], {
      launch: async (root, args, adapter, guard) => {
        install(root, "complete", true, { language: "en" });
        guard(q("list"));
        return [{ status: "blocked" }];
      },
    }),
  );
});
