import fs from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function validateDelegation(root, task) {
  requireValue(
    ["low", "medium", "high", "critical"].includes(task.risk),
    "Risco inválido",
  );
  const paths = task.paths;
  requireValue(Array.isArray(paths) && paths.length, "Escopo inválido");
  for (const path of paths) {
    requireValue(
      typeof path === "string" && !/[\\,]/.test(path),
      "Escopo inválido",
    );
    let dir = root;
    for (const part of path.split("/")) {
      requireValue(
        part && !/[. ]$|[:*?"<>|\x00-\x1f]/.test(part),
        "Escopo inválido",
      );
      dir = join(dir, part);
      requireValue(
        !fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink(),
        "Link no escopo",
      );
    }
  }
}

function overlaps(a, b) {
  const x = a.toLowerCase() + "/";
  const y = b.toLowerCase() + "/";
  return x.startsWith(y) || y.startsWith(x);
}

function schedule(root, tasks, slots = "2") {
  requireValue(
    /^[1-9]\d*$/.test(slots) && Number.isSafeInteger(+slots),
    "Limite inválido",
  );
  const active = tasks.filter((t) => t.status === "running");
  const done = new Set(
    tasks.filter((t) => t.status === "done").map((t) => t.id),
  );
  const wave = [];
  for (const task of tasks) {
    if (active.length >= +slots) break;
    if (task.status !== "pending" || !task.deps.every((id) => done.has(id)))
      continue;
    if (
      active.some((t) =>
        t.paths.some((a) => task.paths.some((b) => overlaps(a, b))),
      )
    )
      continue;
    validateDelegation(root, task);
    task.reservation = randomUUID();
    task.status = "running";
    active.push(task);
    wave.push(task);
  }
  return wave;
}

function update(root, tasks, [cmd, id, text, ...rest]) {
  const find = (key) => tasks.find((t) => t.id === key);
  if (cmd === "wave" && text === undefined) return schedule(root, tasks, id);
  const task = find(id);
  if (cmd === "add") {
    const [paths, skills, risk, acceptance, dependencies] = rest;
    requireValue(
      acceptance && rest.length <= 5 && /^[\w.-]+$/.test(id) && !task,
      "Delegação incompleta ou ID inválido/duplicado",
    );
    const deps = dependencies?.split(",") ?? [];
    requireValue(deps.every(find), "Dependência desconhecida");
    const item = {
      id,
      goal: text,
      paths: paths.replaceAll("\\", "/").split(","),
      skills: skills.split(","),
      risk,
      acceptance,
      deps,
      status: "pending",
    };
    requireValue(
      item.skills.every((s) => s.trim()),
      "Skill vazia",
    );
    validateDelegation(root, item);
    tasks.push(item);
    return item;
  }
  requireValue(task && !rest.length, "Comando ou tarefa inválida");
  if (cmd === "resume" && !text) {
    requireValue(
      ["running", "blocked"].includes(task.status),
      "Sem tarefa a retomar",
    );
    validateDelegation(root, task);
    if (task.status === "blocked") {
      task.status = "pending";
      delete task.reason;
    }
    return task;
  }
  requireValue(
    task.status === "running" && text,
    "Exige tarefa em execução e descrição",
  );
  if (cmd === "checkpoint") task.checkpoint = text;
  else if (cmd === "block")
    Object.assign(task, { status: "blocked", reason: text });
  else if (cmd === "done")
    Object.assign(task, { status: "done", evidence: text });
  else throw new Error("Comando inválido");
  return task;
}

export function queue(root, args, guard) {
  return mutate(root, args, guard);
}

// Validate the whole batch under the same lock as manual reservations.
export function enqueueBatch(root, commands) {
  if (!commands.length) return [];
  return mutate(root, ["batch"], null, commands);
}

function mutate(root, args, guard, batch) {
  let dir = root;
  for (const name of [".agentdevstack", "state"]) {
    dir = join(dir, name);
    if (!fs.lstatSync(dir, { throwIfNoEntry: false })) {
      try {
        fs.mkdirSync(dir, { mode: 0o700 });
      } catch (e) {
        if (e.code !== "EEXIST") throw e;
      }
    }
    requireValue(
      fs.lstatSync(dir).isDirectory(),
      "Esperado diretório sem links",
    );
  }
  const file = join(dir, "queue.json");
  const lock = file + ".lock";
  fs.mkdirSync(lock);
  try {
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    requireValue(
      !stat || (stat.isFile() && stat.nlink === 1),
      "Arquivo de fila inválido",
    );
    const tasks = stat ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
    requireValue(Array.isArray(tasks), "Fila inválida");
    requireValue(
      args.every((s) => s.trim()),
      "Argumento vazio",
    );
    if (!args.length || (args.length === 1 && args[0] === "list")) return tasks;
    guard?.(tasks);
    const result = batch ? batch.map(command => {
      const item = update(root, [], ["add", ...command]);
      const old = tasks.find(t => t.id === item.id);
      if (!old) tasks.push(item);
      else for (const key of Object.keys(item)) {
        if (key !== "status")
          requireValue(JSON.stringify(old[key]) === JSON.stringify(item[key]), "Conflito na fila: " + item.id);
      }
      if (old?.status === "done") {
        tasks[tasks.indexOf(old)] = item;
        return item;
      }
      return old ?? item;
    }) : update(root, tasks, args);
    const temp = file + "." + randomUUID();
    fs.writeFileSync(temp, JSON.stringify(tasks, null, 2), {
      mode: 0o600,
      flag: "wx",
      flush: true,
    });
    fs.renameSync(temp, file);
    return result;
  } finally {
    fs.rmdirSync(lock);
  }
}
