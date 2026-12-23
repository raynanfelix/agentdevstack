import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { queue } from "./queue.mjs";
import { read } from "./setup.mjs";

export function selectModel(models, requested, tempo = "balanced") {
  const free = models.filter((name) =>
    /^opencode\/[a-z0-9._-]+-free$/.test(name),
  );
  const choice =
    requested ||
    free.find((name) =>
      tempo === "economic"
        ? /flash|light|fast/.test(name)
        : tempo === "quality"
          ? !/flash|light|fast/.test(name)
          : true,
    ) ||
    free[0];
  if (!choice || !free.includes(choice))
    throw Error("Selecione modelo opencode/*-free disponível");
  return choice;
}
export function decode(data, code) {
  const parts = [];
  for (const line of data.split("\n").filter((x) => x.trim())) {
    const event = JSON.parse(line);
    if (event.type === "error")
      throw Error(
        event.error?.status === 429
          ? "429: limite do provedor. Retome manualmente."
          : "Erro do provedor",
      );
    if (event.type === "text" && typeof event.part?.text === "string")
      parts.push(event.part.text);
  }
  if (code !== 0 || !parts.join("").trim())
    throw Error("OpenCode sem resposta completa");
  return parts.join("\n");
}

function child(bin, args, cwd, input, timeout) {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, {
      cwd,
      windowsHide: true,
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
    });
    let text = "",
      failure;
    function stop(reason) {
      failure = reason;
      proc.kill();
    }
    const timer = setTimeout(() => stop("Tempo esgotado"), timeout);
    proc.on("error", () => {
      clearTimeout(timer);
      reject(Error("Não foi possível iniciar o executável"));
    });
    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", (chunk) => {
      if (text.length + chunk.length > 2000000) stop("Saída acima do limite");
      else text += chunk;
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (failure) reject(Error(failure));
      else resolve({ code, text });
    });
    proc.stdin.on("error", () => {});
    proc.stdin.end(input);
  });
}

export function openCodeExecutable() {
  if (process.env.AGENTDEVSTACK_OPENCODE_BIN) return process.env.AGENTDEVSTACK_OPENCODE_BIN;
  if (process.platform !== "win32") return "opencode";
  const candidates = [
    ...(process.env.PATH ?? "")
      .split(";")
      .map((dir) => path.join(dir, "opencode.exe")),
    path.join(
      process.env.APPDATA ?? "",
      "npm/node_modules/@opencode/cli/bin/opencode.exe",
    ),
  ];
  const bin = candidates.find(
    (file) => path.isAbsolute(file) && fs.existsSync(file),
  );
  if (!bin)
    throw Error("Defina AGENTDEVSTACK_OPENCODE_BIN com caminho do opencode.exe");
  return bin;
}

async function execute(root, task, packet, adapter, model) {
  const stale = Error("Reserva encerrada");
  function ownership(tasks) {
    const current = tasks.find((t) => t.id === task.id);
    if (
      current?.status !== "running" ||
      current.reservation !== task.reservation
    )
      throw stale;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agentdevstack-worker-"));
  try {
    fs.writeFileSync(
      path.join(dir, "opencode.json"),
      JSON.stringify({
        permissions: [{ action: "*", resource: "*", effect: "deny" }],
      }),
    );
    const args = [
      ...(adapter.prefix ?? []),
      "run",
      "--standalone",
      "--format",
      "json",
      "--model",
      model,
    ];
    const { code, text } = await child(
      adapter.bin,
      args,
      dir,
      JSON.stringify(packet),
      300000,
    );
    const output = decode(text, code);
    const artifact = ".agentdevstack/state/" + randomUUID() + ".txt";
    const current = queue(root, ["list"]).find((item) => item.id === task.id);
    if (current?.status !== "running")
      return { id: task.id, status: "blocked", reason: "Reserva encerrada" };
    fs.writeFileSync(path.join(root, artifact), output, {
      flag: "wx",
      mode: 0o600,
    });
    queue(
      root,
      ["checkpoint", task.id, "Revisar " + artifact + " (" + model + ")"],
      ownership,
    );
    return { id: task.id, status: "review", model, artifact };
  } catch (error) {
    const reason =
      error instanceof SyntaxError ? "Resposta JSON inválida" : error.message;
    try {
      queue(root, ["block", task.id, reason], ownership);
    } catch (conflict) {
      if (conflict !== stale) throw conflict;
      return { id: task.id, status: "blocked", reason: stale.message };
    }
    return { id: task.id, status: "blocked", model, reason };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export async function dispatch(
  root,
  [provider, limit = "2", consent, requested, ...extra],
  adapter,
  guard,
) {
  const profile = JSON.parse(read(root, ".agentdevstack/profile.json") ?? "null");
  if (!profile?.modules?.includes("agents") || profile.agents === "off")
    throw Error("Agentes desativados");
  if (
    !/^[1-8]$/.test(limit) ||
    extra.length ||
    !["native", "opencode"].includes(provider)
  )
    throw Error(
      "dispatch native 2 | dispatch opencode 2 --send [modelo-gratuito]",
    );
  if (provider === "opencode") {
    if (consent !== "--send")
      throw Error("Revise os dados da fila. --send envia missões ao OpenCode.");
    if (!adapter) {
      const bin = openCodeExecutable();
      const result = await child(bin, ["models"], os.tmpdir(), "", 30000);
      if (result.code !== 0) throw Error("Falha ao listar modelos");
      adapter = { bin, models: result.text.split(/\s+/) };
    }
    selectModel(adapter.models, requested);
  } else if (consent) throw Error("dispatch native VAGAS");
  const tasks = queue(
    root,
    ["wave", profile.agents === "limited" ? "1" : limit],
    guard,
  );
  return Promise.all(
    tasks.map((task) => {
      const effort = ["critical", "high"].includes(task.risk)
        ? "quality"
        : (profile.budget ?? "balanced");
      const { id, goal, paths, skills, risk, acceptance, deps } = task;
      const packet = {
        task: { id, goal, paths, skills, risk, acceptance, deps },
        effort,
        language: profile.language ?? "pt-BR",
        instruction:
          provider === "native"
            ? "Leia as skills indicadas. Trabalhe só nos caminhos reservados, preserve alterações concorrentes, confira critérios com testes, reporte arquivos, riscos e evidências. Não publique nem delegue."
            : "Produza proposta textual autocontida para revisão com o material fornecido. Sem ferramentas ou acesso a arquivos. Declare lacunas, skills não lidas e testes não executados. Não afirme ter implementado.",
      };
      if (provider === "native") return packet;
      return execute(
        root,
        task,
        packet,
        adapter,
        selectModel(adapter.models, requested, effort),
      );
    }),
  );
}
