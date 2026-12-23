import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { read, commitChanges } from "./setup.mjs";
import { inventory } from "./inventory.mjs";
import { baselineSource } from "./bootstrap.mjs";
import { checks } from "./onboard-checks.mjs";
import { enqueueBatch, queue } from "./queue.mjs";
import { gate } from "./gate.mjs";

const dir = ".agentdevstack/state/onboarding/";
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const load = (root, name) => JSON.parse(read(root, dir + name + ".json") ?? "null");

function markdown(value) {
  const plan = value.findings !== undefined;
  const lines = [
    "# Project Onboarding · " + (plan ? "Plano" : "Relatório"),
    "", "Plano " + value.id, "",
    "Tecnologias detectadas: " + (value.architecture.stacks.join(", ") || "revisão manual"),
    "Manifestos: " + value.dependencies.manifests,
    "Controle interno: " + value.check.guidance,
  ];
  if (value.protectEnv) lines.push("Após aprovação, acrescentar /.env ao .gitignore da raiz. Não alterar o arquivo .env.");
  if (value.trackedEnv) lines.push("Atenção: .env rastreado pelo Git. A entrega está bloqueada.");
  if (!plan) {
    lines.push("", value.ready ? "Evidências aceitas nesta versão." : "Entrega bloqueada.",
      ...value.blockers.map(reason => "- " + reason), "",
      "Missões com evidência: " + value.work.filter(w => w.evidence).length + "/" + value.work.length,
      "", "## Controles observados", "", "| Controle | Antes | Agora |", "|---|---|---|");
    const signal = flag => flag ? "detectado" : "sem sinal";
    for (const [key, flag] of Object.entries(value.current))
      lines.push("| " + key + " | " + signal(value.before[key]) + " | " + signal(flag) + " |");
  }
  lines.push("", plan ? "## Melhorias propostas" : "## Sinais para conferir", "");
  for (const item of value.findings ?? value.signals)
    lines.push("### " + item.priority + " · " + item.title, "",
      "Risco " + item.risk + " · esforço " + item.effort + " · custo " + item.cost + " · " + item.scope,
      "", item.acceptance, "");
  return [...lines, "## Limites", "", ...value.limitations.map(note => "- " + note), ""].join("\n");
}

function save(root, name, value) {
  const outputs = [[dir + name + ".json", JSON.stringify(value, null, 2) + "\n"]];
  if (name !== "approved") outputs.push([dir + name + ".md", markdown(value)]);
  const changes = outputs.map(([file, after]) => ({ name: file, before: read(root, file), after }));
  commitChanges(root, changes.filter(c => c.before !== c.after));
  return value;
}

function environment(root, git) {
  if (!git) return { trackedEnv: false, protectEnv: false };
  const run = (...args) => execFileSync("git", ["-c", "core.fsmonitor=false", ...args],
    { cwd: root, encoding: "utf8", timeout: 10000 });
  const trackedEnv = !!run("ls-files", "--cached", "--", ".env").trim();
  const present = fs.lstatSync(path.join(root, ".env"), { throwIfNoEntry: false })?.isFile();
  const protectEnv = !!present && !trackedEnv &&
    !!run("ls-files", "--others", "--exclude-standard", "--", ".env").trim();
  return { trackedEnv, protectEnv };
}

function protectEnvironment(root) {
  const before = read(root, ".gitignore");
  if (!before) throw Error("Restaure o .gitignore do setup");
  const newline = before.includes("\r\n") ? "\r\n" : "\n";
  const after = before + (before.endsWith("\n") ? "" : newline) + "/.env" + newline;
  commitChanges(root, [{ name: ".gitignore", before, after }]);
}

function planFor(root, profile, scan) {
  const git = fs.existsSync(path.join(root, ".git"));
  const version = git ? gate(root, ["snapshot"]) : null;
  const proposal = {
    ...scan,
    ...environment(root, git),
    version,
    check: checks(root),
    profile,
    limitations: [
      ...scan.limitations,
      ...(git ? [] : ["Sem Git, a aprovação cobre apenas o inventário e os controles. Revisão final indisponível."]),
    ],
  };
  return { id: hash(proposal), status: "awaiting-approval", ...proposal };
}

function task(finding) {
  const { id, title, scope, risk, acceptance } = finding;
  return ["onboard-" + id + "-" + hash(finding).slice(0, 12),
    title, scope, "agentdevstack", risk, acceptance];
}

function runApproved(root, plan) {
  const { command } = plan.check;
  const snapshot = () => plan.version ? gate(root, ["snapshot"]).fingerprint : null;
  const before = snapshot();
  const check = command ? checks(root, true, command) : plan.check;
  const fingerprint = snapshot();
  if (fingerprint !== before)
    throw Error("Alteração concorrente durante a verificação. Repita o controle na versão estável.");
  if (hash(check.command) !== hash(command))
    throw Error("Controle diferente do aprovado. Gere novo plano.");
  const data = { plan, check, fingerprint };
  return save(root, "approved", { ...data, checksum: hash(data) });
}

function report(root, approved) {
  const scan = inventory(root);
  const tasks = queue(root, ["list"]);
  const work = approved.plan.findings.map(f => {
    const id = task(f)[0];
    const t = tasks.find(item => item.id === id);
    return { id, priority: f.priority, status: t?.status ?? "missing",
      evidence: Boolean(t?.status === "done" && t.evidence?.trim()) };
  });
  const current = fs.existsSync(path.join(root, ".git")) ? gate(root, ["status"]) : null;
  const added = scan.findings.filter(f => !work.some(t => t.id === task(f)[0]));
  const stale = !!approved.check.command && approved.fingerprint !== (current?.fingerprint ?? null);
  const { trackedEnv, protectEnv } = environment(root, !!current);
  const blockers = [];
  if (trackedEnv) blockers.push(".env rastreado pelo Git. Revisar exposição antes de liberar.");
  if (protectEnv) blockers.push(".env local sem proteção. Gere novo plano.");
  if (stale) blockers.push("Código mudou. Execute onboard retest");
  if (approved.check.command && approved.check.status === "pending")
    blockers.push("Controle local indisponível");
  if (!approved.plan.version) blockers.push("Plano sem versão Git. Gere novo plano na raiz Git");
  if (approved.check.status === "failed") blockers.push("Controle local reprovado");
  if (work.some(t => !t.evidence)) blockers.push("Missões sem conclusão comprovada");
  if (added.length) blockers.push("Novas lacunas exigem novo plano");
  if (!current?.verified) blockers.push("Falta verificação da versão atual");
  if (!current?.reviewed) blockers.push("Falta revisão independente válida");
  if (current?.open.length) blockers.push("Achados em aberto");
  if (!blockers.length) gate(root, ["check"]);
  return save(root, "report", {
    id: approved.plan.id, ready: !blockers.length, blockers, stale,
    check: approved.check, work, gate: current, added, trackedEnv,
    before: approved.plan.controls, current: scan.controls,
    architecture: scan.architecture, dependencies: scan.dependencies,
    signals: scan.findings, limitations: [...new Set([...approved.plan.limitations, ...scan.limitations])],
  });
}

function execute(root, profile, [action, id], initial) {
  const approved = load(root, "approved");
  if (approved) {
    const { checksum, ...data } = approved;
    if (hash(data) !== checksum) throw Error("Falha de integridade no registro de aprovação");
  }
  if (action === "report" || action === "check" || action === "retest") {
    if (!approved) throw Error("Aprove primeiro com onboard apply ID");
    if (action === "retest") {
      const command = approved.plan.check.command;
      if (!command) throw Error("Sem controle interno aprovado. Use os testes do projeto.");
      return report(root, runApproved(root, approved.plan));
    }
    return report(root, approved);
  }
  if (action === "apply" && approved?.plan.id === id) return report(root, approved);
  const scan = initial ?? inventory(root);
  if (!scan.existing) {
    if (action === "start") return null;
    throw Error("Nenhum projeto existente reconhecido");
  }
  if (action === "start" && approved) return report(root, approved);
  const plan = planFor(root, profile, scan);
  if (action !== "apply") return save(root, "plan", plan);
  if (id !== plan.id || hash(load(root, "plan")) !== hash(plan) ||
      read(root, dir + "plan.md") !== markdown(plan))
    throw Error("Plano ausente ou alterado. Execute onboard plan e confirme a nova versão.");
  if (plan.version) gate(root, ["invalidate"]);
  enqueueBatch(root, plan.findings.map(task));
  if (plan.protectEnv) protectEnvironment(root);
  commitChanges(root, plan.check.changes.map(name => ({
    name, before: null, after: baselineSource(name),
  })));
  return report(root, runApproved(root, plan));
}

export function onboard(root, args) {
  const profile = JSON.parse(read(root, ".agentdevstack/profile.json") ?? "null");
  if (profile?.mode !== "complete") throw Error("Requer perfil complete");
  if (!(args.length === 1 && ["start","plan","report","check","retest"].includes(args[0])) &&
      !(args.length === 2 && args[0] === "apply" && /^[a-f0-9]{64}$/.test(args[1])))
    throw Error("onboard plan | apply ID | report | retest | check");
  const initial = args[0] === "start" ? inventory(root) : null;
  if (initial && !initial.existing) return null;
  // Reuse the queue's directory and link checks before taking a separate lock.
  queue(root, ["list"]);
  const lock = path.join(root, ".agentdevstack/state/onboarding.lock");
  fs.mkdirSync(lock);
  try {
    return execute(root, profile, args, initial);
  } finally {
    fs.rmdirSync(lock);
  }
}
