#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const { homedir } = require("node:os");
const { execFileSync } = require("node:child_process");

const home = homedir();
const root = path.join(home, "raynan-engineering");
const repo = "raynanfelix/raynan-engineering";
const git = (...args) => execFileSync("git", args, {
  cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"]
}).trim();

function main(action = "install") {
  if (!["install", "update", "uninstall"].includes(action) || process.argv.length > 3)
    throw Error("Use install | update | uninstall");
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 4)) throw Error("Node 22.4+");
  if (!fs.existsSync(root)) {
    if (action === "uninstall") throw Error("Pacote local ausente. Confira os atalhos.");
    execFileSync("gh", ["repo", "clone", "github.com/" + repo, root, "--", "--branch", "main"], {
      cwd: home, stdio: "inherit"
    });
  }
  if (fs.lstatSync(root).isSymbolicLink() || !fs.existsSync(path.join(root, ".git")))
    throw Error("Pasta Git invalida: " + root);
  const origin = git("remote", "get-url", "origin").replace(/\.git$/, "");
  if (!["https://github.com/" + repo, "git@github.com:" + repo].includes(origin))
    throw Error("Origem Git inesperada");
  if (git("branch", "--show-current") !== "main" || git("status", "--porcelain"))
    throw Error("Use main sem alteracoes locais");
  if (action !== "uninstall") {
    git("fetch", "origin", "refs/heads/main");
    git("merge-base", "--is-ancestor", "HEAD", "FETCH_HEAD");
    git("merge", "--ff-only", "FETCH_HEAD");
  }
  const cli = path.join(root, "raynan.mjs");
  const remove = action === "uninstall";
  if (!remove) execFileSync(process.execPath, [cli, "clients"], { cwd: root, stdio: "inherit" });
  execFileSync(process.execPath, [cli, "register", remove ? "remove" : "install", "--apply"],
    { cwd: root, stdio: "inherit" });
  console.log(remove ? "Atalhos removidos. Projetos e clone preservados." :
    "Raynan Engineering pronto. Abra uma nova sessao no projeto.");
}

try {
  main(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
