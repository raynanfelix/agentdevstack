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
  if (remove) {
    console.log("Atalhos removidos. Seus projetos e os arquivos locais da ferramenta foram preservados.");
    return;
  }
  console.log("AgentDevStack " + require("./package.json").version + " pronto neste computador.");
  console.log("Assistentes detectados: " + (clients.join(", ") || "nenhum identificado automaticamente"));
  console.log("Arquivos atualizados: " + files.length + ". Atalhos alterados: " + links.length + ".");
  if (action === "update") console.log("Atualize os projetos separadamente para manter as escolhas de cada um.");
  console.log("Abra uma nova conversa no projeto e diga: Use AgentDevStack e me guie passo a passo.");
  console.log('Se preferir, abra o terminal na pasta do projeto e rode node "$HOME/.agentdevstack-cli/agentdevstack.mjs" guide');
}

main(process.argv[2]).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
