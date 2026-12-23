import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { browser } from "../lib/browser.mjs";

function project(t, browser = "auto") {
  const root = fs.mkdtempSync(join(tmpdir(), "browser-fixture-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(join(root, ".agentdevstack"));
  fs.writeFileSync(
    join(root, ".agentdevstack/profile.json"),
    JSON.stringify({ browser, modules: ["browser"] }),
  );
  return root;
}

test("browser respects profile and rejects remote URLs and redirected state", async (t) => {
  const args = ["http://127.0.0.1:12345/", "expected"];
  await assert.rejects(browser(project(t, "off"), args), /desativado/);
  const root = project(t);
  await assert.rejects(
    browser(root, ["https://example.org/", "expected"]),
    /127.0.0.1/,
  );
  fs.symlinkSync(root, join(root, ".agentdevstack/state"), "junction");
  await assert.rejects(browser(root, args), /estado/);
});

test("real browser waits for rendered text and rejects hidden text", async (t) => {
  const root = project(t);
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(
      '<body><p hidden>secret</p><script>setTimeout(()=>document.body.append("ready"),200)</script>',
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const result = await browser(root, [url, "ready"]);
  assert.equal(result.ok, true);
  assert.equal(
    JSON.parse(fs.readFileSync(join(root, result.artifact))).ok,
    true,
  );
  await assert.rejects(browser(root, [url, "secret"]), /visível/);
  const dir = join(root, ".agentdevstack/state");
  const reports = fs
    .readdirSync(dir)
    .map((name) => fs.readFileSync(join(dir, name), "utf8"));
  assert.ok(reports.some((report) => JSON.parse(report).ok === false));
  assert.ok(reports.every((report) => !report.includes("secret")));
});

test("browser blocks redirects to a different loopback port before contact", async (t) => {
  const root = project(t);
  let contacts = 0;
  const target = createServer((req, res) => {
    contacts++;
    res.end("foreign");
  });
  await new Promise((resolve) => target.listen(0, "127.0.0.1", resolve));
  t.after(() => target.close());
  const source = createServer((req, res) => {
    res.writeHead(302, {
      location: "http://127.0.0.1:" + target.address().port + "/",
    });
    res.end();
  });
  await new Promise((resolve) => source.listen(0, "127.0.0.1", resolve));
  t.after(() => source.close());
  await assert.rejects(
    browser(root, [
      "http://127.0.0.1:" + source.address().port + "/",
      "foreign",
    ]),
  );
  assert.equal(contacts, 0);
});

test("journey fills a form, submits once and checks the next state", async (t) => {
  const root = project(t);
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(
      `<body><input id="name"><button onclick="document.body.innerText=document.querySelector('#name').value">OK</button>`,
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const args = [
    url,
    "--steps",
    JSON.stringify([
      ["fill", "#name", "Example"],
      ["click", "button"],
      ["expect", "Example"],
    ]),
  ];
  const report = await browser(root, args);
  assert.equal(report.steps, 3);
  assert.ok(
    !fs.readFileSync(join(root, report.artifact), "utf8").includes("Example"),
  );
  await assert.rejects(
    browser(root, [url, "--steps", '[["click","button"]]']),
    /etapas/,
  );
  await assert.rejects(
    browser(root, [url, "--steps", '[["eval","abc"],["expect","x"]]']),
    /etapas/,
  );
});

test("bad journey JSON never echoes submitted text", async (t) => {
  await assert.rejects(
    browser(project(t), ["http://127.0.0.1:3000/", "--steps", "SENSITIVE"]),
    (error) => !error.message.includes("SENSITIVE"),
  );
});
