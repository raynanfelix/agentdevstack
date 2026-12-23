import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { inspect } from "../lib/inspect.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "agentdevstack-inspect-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(name, value) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      typeof value === "string" ? value : JSON.stringify(value),
    );
  }
  return { root, put };
}

test("health separates JS and Python gaps without executing scripts", async (t) => {
  const { root, put } = fixture(t);
  put("package.json", { scripts: { lint: "never-execute" } });
  put("pyproject.toml", "[tool.pytest.ini_options]");
  put(".github/workflows/build.yml", "name: build");
  const result = await inspect(root, ["health"]);
  assert.deepEqual(result.stacks, ["javascript", "python"]);
  assert.ok(result.gaps.includes("javascript.test"));
  assert.ok(result.gaps.includes("python.lint"));
  assert.ok(result.gaps.includes("ci.test"));
  assert.ok(!result.gaps.includes("python.test"));
  assert.ok(!result.gaps.includes("javascript.lint"));
});

test("tools uses local metadata only, redacts MCP and separates unknown cost", async (t) => {
  const { root, put } = fixture(t);
  put(".config/opencode/opencode.json", {
    mcp: { demo: { enabled: false, command: ["SECRET"] } },
    provider: {
      custom: {
        models: { unknown: {}, basic: { cost: { input: 0, output: 0 } } },
      },
    },
  });
  put(".cache/opencode/models.json", {
    opencode: {
      models: {
        "demo-free": { cost: { input: 0, output: 0 } },
        paid: { cost: { input: 1, output: 3 } },
      },
    },
  });
  const result = await inspect(root, ["tools"], { home: root });
  assert.deepEqual(result.freeCandidates, [
    "custom/basic",
    "opencode/demo-free",
  ]);
  assert.equal(result.mcp.disabled, 1);
  assert.equal(result.mcp.runtime, "unknown");
  assert.ok(!JSON.stringify(result).includes("SECRET"));
});

const sha = "a".repeat(40);
function pr(extra = {}) {
  return {
    number: 12,
    headRefOid: sha,
    state: "OPEN",
    isDraft: false,
    mergeStateStatus: "CLEAN",
    reviewDecision: "APPROVED",
    latestReviews: [
      { state: "APPROVED", commit: { oid: sha }, body: "SECRET" },
    ],
    files: [{ path: "sample.js" }],
    changedFiles: 1,
    statusCheckRollup: [
      { name: "lint", status: "COMPLETED", conclusion: "SUCCESS" },
    ],
    ...extra,
  };
}
function query(...responses) {
  return inspect(".", ["pr", "12"], {
    run: async (tool, args) => {
      if (tool === "git") return "git@github.com:org/repo.git";
      assert.equal(tool, "gh");
      assert.ok(args.includes("github.com/org/repo"));
      return JSON.stringify(responses.shift());
    },
  });
}

test("PR compares full heads, omits review bodies and never authorizes merge", async () => {
  const result = await query(pr(), pr());
  assert.equal(result.head, sha);
  assert.deepEqual(result.blockers, []);
  assert.equal(result.manualReviewRequired, true);
  assert.ok(!JSON.stringify(result).includes("SECRET"));
  await assert.rejects(query(pr(), pr({ headRefOid: "b".repeat(40) })));
  await assert.rejects(query(pr({ headRefOid: "abc" }), pr()));
  await assert.rejects(inspect(".", ["pr", "--web"]));
});

test("PR reports stale approval, missing files and pending checks", async () => {
  const incomplete = pr({
    latestReviews: [{ state: "APPROVED", commit: { oid: "b".repeat(40) } }],
    changedFiles: 2,
    statusCheckRollup: [{ name: "test", status: "IN_PROGRESS" }],
  });
  const result = await query(incomplete, incomplete);
  for (const reason of ["review", "files", "checks"])
    assert.ok(result.blockers.includes(reason));
});

test("OpenCode live MCP status never prints server URLs, auth or raw data", async () => {
  const run = async () => "No MCP servers configured";
  const empty = await inspect(".", ["mcp"], { run });
  assert.equal(empty.runtime, "empty");
  const result = await inspect(".", ["mcp"], {
    run: async () =>
      "demo connected https://private/?token=SECRET\nother disconnected https://private/connected",
  });
  assert.equal(result.connected, 1);
  assert.equal(result.disconnected, 1);
  assert.ok(!JSON.stringify(result).includes("SECRET"));
  assert.equal(
    (await inspect(".", ["mcp"], { run: async () => "unknown response" }))
      .runtime,
    "unknown",
  );
});

test("ambiguous MCP descriptions do not assert a connection", async () => {
  const report = await inspect(".", ["mcp"], {
    run: async () => "demo not connected",
  });
  assert.equal(report.runtime, "unknown");
  assert.equal(report.connected, 0);
});

test("PR without CI still needs an agent on the exact head", async () => {
  const data = pr({
    reviewDecision: "",
    latestReviews: [],
    statusCheckRollup: [],
  });
  const result = await query(data, data);
  assert.deepEqual(result.blockers, ["review"]);
  assert.equal(result.assignment.head, sha);
  assert.equal(result.assignment.role, "independent-reviewer");
  assert.equal(result.assignment.number, 12);
  assert.deepEqual(
    (await query(pr({ statusCheckRollup: [] }), pr())).blockers,
    [],
  );
});
test("absence of optional Actions is not a health gap", async (t) => {
  const { root } = fixture(t);
  const report = await inspect(root, ["health"]);
  assert.equal(
    report.gaps.some((g) => g.startsWith("ci.")),
    false,
  );
});
