import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  rmdirSync,
} from "node:fs";
import { join, relative, resolve, sep, isAbsolute } from "node:path";

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function inspect(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  requireThat(!stat?.isSymbolicLink(), "Gate recusa link simbólico");
  return stat;
}

function file(root, name) {
  const local = relative(root, resolve(root, name));
  requireThat(
    local && !isAbsolute(local) && local.split(sep)[0] !== "..",
    "Arquivo fora do projeto",
  );
  let path = root;
  for (const part of local.split(sep)) {
    path = join(path, part);
    if (!inspect(path)) return null;
  }
  const stat = inspect(path);
  requireThat(stat.isFile(), "Esperado arquivo regular: " + name);
  return { path, stat };
}

const digest = (data) => createHash("sha256").update(data).digest("hex");

function snapshot(root) {
  const git = (...args) =>
    execFileSync(
      "git",
      [
        "-c",
        "core.fsmonitor=false",
        "-c",
        "core.untrackedCache=false",
        ...args,
      ],
      { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
    );
  requireThat(
    git("rev-parse", "--show-prefix").trim() === "",
    "Execute na raiz Git",
  );
  const revision = git("rev-parse", "--revs-only", "HEAD").trim() || "UNBORN";
  const index = git("ls-files", "--stage", "-z");
  requireThat(
    !/(?:^|\0)160000 /.test(index),
    "Submódulos exigem revisão separada",
  );
  const hash = createHash("sha256").update(JSON.stringify([revision, index]));
  const entries = new Map();
  const names = git(
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "-z",
  );
  requireThat(!names.includes("\uFFFD"), "Nome de arquivo inválido");
  for (const name of names.split("\0").filter(Boolean)) {
    requireThat(
      !name.startsWith(".agentdevstack/state/"),
      "Ignore .agentdevstack/state/ no Git",
    );
    const item = file(root, name);
    const entry = JSON.stringify([
      name,
      item?.stat.mode,
      item && digest(readFileSync(item.path)),
    ]);
    hash.update(entry);
    if (item) entries.set(name, entry);
  }
  const tree = digest(JSON.stringify([...entries.values()].sort()));
  return { revision, fingerprint: hash.digest("hex"), tree };
}

function archive(dir, sha256, bytes) {
  requireThat(/^[a-f0-9]{64}$/.test(sha256), "Hash inválido");
  const path = join(dir, sha256 + ".json");
  const stat = inspect(path);
  if (!stat && bytes) {
    writeFileSync(path, bytes, { flag: "wx", mode: 0o600, flush: true });
    return;
  }
  requireThat(
    stat?.isFile() &&
      stat.nlink === 1 &&
      stat.size <= 1024 * 1024 &&
      digest(readFileSync(path)) === sha256,
    "Evidência arquivada ausente ou alterada",
  );
}

function id(value) {
  requireThat(
    /^[A-Za-z0-9][A-Za-z0-9_.@-]{0,100}$/.test(value || ""),
    "Identificador inválido",
  );
  return value.toLowerCase();
}

export function gate(root, args) {
  inspect(root);
  let dir = root;
  for (const part of [".agentdevstack", "state"]) {
    dir = join(dir, part);
    if (!inspect(dir)) mkdirSync(dir, { mode: 0o700 });
    requireThat(inspect(dir).isDirectory(), "Estado inválido");
  }
  const lock = join(dir, "gate.lock");
  mkdirSync(lock);
  try {
    return evaluate(root, dir, args);
  } finally {
    rmdirSync(lock);
  }
}

function evaluate(root, dir, args) {
  const [action, a, b] = args;
  const sizes = new Map([
    ["invalidate", 1],
    ["snapshot", 1],
    ["status", 1],
    ["verify", 3],
    ["review", 3],
    ["finding", 4],
    ["resolve", 4],
    ["check", 1],
  ]);
  requireThat(
    sizes.get(action) === args.length,
    "Uso: gate snapshot|status|verify|review|finding|resolve|check",
  );
  const current = snapshot(root);
  if (action === "snapshot") return current;
  const journal = join(dir, "gate.jsonl");
  const stat = inspect(journal);
  requireThat(!stat || (stat.isFile() && stat.nlink === 1), "Estado inseguro");
  const events = stat
    ? readFileSync(journal, "utf8")
        .trimEnd()
        .split("\n")
        .map((line) => JSON.parse(line))
    : [];
  const open = new Map();
  let verification, review;
  for (const event of events) {
    switch (event.action) {
      case "invalidate":
        verification = review = null;
        break;
      case "finding":
        open.set(event.id, event);
        verification = review = null;
        break;
      case "resolve":
        open.delete(event.id);
        review = null;
        break;
      case "verify":
        verification = event;
        review = null;
        break;
      case "review":
        review = event;
        break;
      default:
        throw new Error("Registro inválido");
    }
  }
  if (action === "review" || action === "check") {
    requireThat(
      !events.some((e) => e.action === "finding" && e.tree === current.tree),
      "Árvore já reprovada",
    );
  }
  if (action === "invalidate") {
    appendFileSync(
      journal,
      JSON.stringify({ action, at: new Date().toISOString() }) + "\n",
      { mode: 0o600 },
    );
    return { invalidated: true };
  }
  const fresh = verification?.fingerprint === current.fingerprint;
  if (action === "status") {
    for (const event of events)
      if (event.action !== "invalidate") archive(dir, event.sha256);
    const rejected = events.some(
      (e) => e.action === "finding" && e.tree === current.tree,
    );
    return {
      ...current,
      verified: fresh,
      author: fresh ? verification.actor : null,
      reviewed: !!(
        fresh &&
        !open.size &&
        !rejected &&
        review?.fingerprint === current.fingerprint &&
        review.actor !== verification.actor
      ),
      previouslyRejected: rejected,
      open: [...open.values()].map(({ id, severity }) => ({ id, severity })),
    };
  }
  if (action === "check") {
    requireThat(!open.size, "Pendências: " + [...open.keys()].join(", "));
    requireThat(
      fresh &&
        review?.fingerprint === current.fingerprint &&
        review.actor !== verification.actor,
      "Execute verify e review independentes para a versão atual",
    );
    for (const event of events)
      if (event.action !== "invalidate") archive(dir, event.sha256);
    return {
      ok: true,
      ...current,
      author: verification.actor,
      reviewer: review.actor,
    };
  }
  const artifact = file(root, args.at(-1));
  requireThat(
    artifact && artifact.stat.size <= 1024 * 1024,
    "Evidência ausente ou acima de 1 MiB",
  );
  const bytes = readFileSync(artifact.path);
  const proof = JSON.parse(bytes);
  const event = {
    ...current,
    action,
    at: new Date().toISOString(),
    sha256: digest(bytes),
  };
  requireThat(
    proof.action === action &&
      JSON.stringify(proof.args) === JSON.stringify(args.slice(1, -1)) &&
      proof.revision === current.revision &&
      proof.fingerprint === current.fingerprint &&
      proof.result === (action === "finding" ? "fail" : "pass") &&
      typeof proof.details === "string" &&
      proof.details.trim(),
    "Evidência inválida ou desatualizada",
  );
  if (action === "finding") {
    event.id = id(a);
    requireThat(
      !open.has(event.id) && ["critical", "high"].includes(b),
      "Achado duplicado ou severidade inválida",
    );
    event.severity = b;
  } else {
    event.actor = id(action === "resolve" ? b : a);
    if (action !== "verify") {
      requireThat(
        fresh && verification.actor !== event.actor,
        "Exige verificação atual e revisor independente",
      );
      if (action === "resolve") {
        event.id = id(a);
        const finding = open.get(event.id);
        requireThat(
          finding && finding.tree !== current.tree,
          "Achado ausente ou sem alteração",
        );
      } else requireThat(!open.size, "Resolva os achados antes da revisão");
    }
  }
  archive(dir, event.sha256, bytes);
  appendFileSync(journal, JSON.stringify(event) + "\n", { mode: 0o600 });
  return event;
}
