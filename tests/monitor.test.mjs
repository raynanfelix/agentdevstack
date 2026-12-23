import test from "node:test";
import assert from "node:assert/strict";
import { monitor } from "../lib/monitor.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { install } from "../lib/setup.mjs";
test("monitor runs bounded checks and stops after review detects blockers", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "monitor-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  install(root, "complete", true);
  fs.mkdirSync(path.join(root, ".github/workflows"), { recursive: true });
  fs.writeFileSync(
    path.join(root, ".github/workflows/sample.yml"),
    "name: sample",
  );
  const report = await monitor(root, ["health", "2", "60"], {
    pause: async () => {},
  });
  assert.equal(report.reports.length, 2);
  assert.ok(
    JSON.parse(
      fs.readFileSync(path.join(root, report.reports[1])),
    ).gaps.includes("ci.test"),
  );
  const pr = await monitor(root, ["pr", "3", "60", "5"], {
    readStatus: async () => ({ blockers: ["checks"] }),
  });
  assert.equal(pr.reports.length, 1);
  assert.equal(pr.reason, "blocked");
  await assert.rejects(monitor(root, ["health", "500000", "0"]));
  install(root, "essential", true);
  await assert.rejects(monitor(root, ["health", "1", "60"]));
});
