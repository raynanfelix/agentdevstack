#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const { homedir } = require("node:os");
const { createHash } = require("node:crypto");
const home = homedir();
const dir = ".agentdevstack-cli";
const root = path.join(home, dir);
const digest = text => createHash("sha256").update(text).digest("hex");

function runtime(read) {
  const manifest = dir + "/manifest.json";
  const before = read(home, manifest);
  if (before === null && fs.existsSync(root))
    throw Error("Missing manifest in " + root);
  const previous = JSON.parse(before ?? "{}");
  const hashes = {};
  const changes = [];
  const files = ["package.json", "agentdevstack.mjs"];
  for (const folder of ["lib", "docs", "skill"]) {
    for (const name of fs.readdirSync(path.join(__dirname, folder), { recursive: true })) {
      const file = folder + "/" + name.replaceAll("\\", "/");
      if (fs.lstatSync(path.join(__dirname, file)).isFile() && /\.(md|mjs)$/.test(file))
        files.push(file);
    }
  }
  for (const file of files.sort()) {
    const name = dir + "/" + file;
    const old = read(home, name);
    const after = read(__dirname, file);
    hashes[file] = digest(after);
    if (old === after) continue;
    if (old !== null && digest(old) !== previous[file])
      throw Error("Preserving local edits: " + name);
    changes.push({ name, before: old, after });
  }
  const after = JSON.stringify(hashes, null, 2);
  if (before !== after) changes.push({ name: manifest, before, after });
  return changes;
}

async function main(action = "install") {
  if (!["install", "update", "uninstall"].includes(action) || process.argv.length > 3)
    throw Error("Use install | update | uninstall");
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 4)) throw Error("Node 22.4+");
  const { detect, registration } = await import("./lib/register.mjs");
  const { read, commitChanges } = await import("./lib/setup.mjs");
  const remove = action === "uninstall";
  const clients = detect(home);
  const links = registration(home, remove ? "remove" : "install", root);
  const files = remove ? [] : runtime(read);
  commitChanges(home, [...files, ...links]);
  console.log({ clients, runtimeFilesChanged: files.length, shortcuts: links.map(c => c.name) });
  console.log(remove ? "Shortcuts removed. Projects and local CLI preserved." :
    "AgentDevStack ready. Open a new session in your project.");
}

main(process.argv[2]).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
