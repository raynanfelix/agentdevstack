import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { read, commitChanges } from "./setup.mjs";

const clients = [
  ["Codex", ".codex", "codex"],
  ["Claude Code", ".claude", "claude"],
  ["OpenCode", ".config/opencode", "opencode"],
  ["Cursor", ".cursor", "cursor"],
  ["Gemini CLI", ".gemini", "gemini"],
  ["Copilot", ".copilot", "copilot"],
];

function hasConfig(home, dir) {
  const folder = path.join(home, dir);
  if (!fs.statSync(folder, { throwIfNoEntry: false })?.isDirectory()) return false;
  const managed = { ".claude": "skills", ".config/opencode": "commands" }[dir];
  if (!managed) return true;
  const entries = fs.readdirSync(folder);
  if (entries.some(entry => entry !== managed)) return true;
  if (!entries.includes(managed)) return false;
  return fs.readdirSync(path.join(folder, managed)).some(entry =>
    !/^(setup-raynan|(?:setup-raynan|raynan-(?:pr|team|review|build))\.md)$/.test(entry)
  );
}

export function detect(home, search = process.env.PATH ?? "") {
  const suffixes = process.platform === "win32" ? [".exe", ".cmd", ".bat"] : [""];
  return clients.filter(([, dir, bin]) =>
    hasConfig(home, dir) ||
    search.split(path.delimiter).some(folder => path.isAbsolute(folder) &&
      suffixes.some(ext => fs.existsSync(path.join(folder, bin + ext))))
  ).map(([name]) => name);
}

export function register(home, action, apply) {
  if (!["install", "remove"].includes(action))
    throw Error("register install|remove [--apply]");
  const source = fileURLToPath(new URL("../", import.meta.url)).replaceAll(
    "\\",
    "/",
  );
  const prompt =
    "Use a skill local em " +
    source +
    "skill/SKILL.md com a CLI " +
    source +
    "raynan.mjs no diretório do projeto. Leia a skill inteira antes de começar. Se indisponível, informe o caminho ausente.\n";
  const skill =
    "---\nname: setup-raynan\ndescription: Preparar um projeto novo ou existente com Raynan Engineering, revisar lacunas ou trocar seu perfil de engenharia.\n---\n" +
    prompt;
  const files = {
    ".config/opencode/commands/raynan-pr.md":
      "---\ndescription: Revisar PR em contexto independente sem publicar\nagent: plan\nsubagent: true\n---\n" +
      "Leia " +
      source +
      "docs/native.md, seção Revisor de PR. Você já é o revisor. Não delegue. Valide o argumento como um único número antes de usar a CLI " +
      source +
      "raynan.mjs. Número do PR: $ARGUMENTS\n",
    ".config/opencode/commands/raynan-build.md":
      "---\ndescription: Implementar escopo aprovado e validar o diff local\nagent: build\n---\n" +
      "Use o roteiro " +
      source +
      "docs/native.md, seção Implementação. Trabalhe no projeto aberto, respeite permissões e execute testes reais. Escopo: $ARGUMENTS\n",
    ".config/opencode/commands/raynan-review.md":
      "---\ndescription: Revisar mudanças locais sem editar\nagent: plan\n---\n" +
      "Use " +
      source +
      "docs/native.md, seção Revisão. Somente leitura, não edite nem publique. Escopo: $ARGUMENTS\n",
    ".config/opencode/commands/raynan-team.md":
      "---\ndescription: Distribuir tarefas da fila Raynan aos agentes nativos\n---\n" +
      "Leia " +
      source +
      "docs/dispatch.md. Confira o perfil e a fila. Use dispatch native com limite numérico validado e lance um subagente independente por missão reservada se houver capacidade autorizada. Confira arquivos e testes antes de concluir cada tarefa. Sem capacidade, não reserve. Nunca envie ao provedor via --send implicitamente. Pedido: $ARGUMENTS\n",
    ".agents/skills/setup-raynan/SKILL.md": skill,
    ".claude/skills/setup-raynan/SKILL.md": skill,
    ".config/opencode/commands/setup-raynan.md":
      "---\ndescription: Diagnosticar e configurar Raynan Engineering\n---\n" +
      prompt +
      "Pedido do usuário: $ARGUMENTS\n",
  };
  const found = detect(home);
  for (const [client, dir] of clients.slice(3)) {
    const name = dir + "/skills/setup-raynan/SKILL.md";
    if (found.includes(client) || fs.existsSync(path.join(home, name)))
      files[name] = skill;
  }
  const changes = [];
  for (const [name, content] of Object.entries(files)) {
    const before = read(home, name);
    if (before !== null && before !== content)
      throw Error("Preservando personalização: " + name);
    const after = action === "remove" ? null : content;
    if (before !== after) changes.push({ name, before, after });
  }
  if (apply) commitChanges(home, changes);
  return changes.map((c) => c.name);
}
