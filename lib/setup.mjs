import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { homedir } from "node:os";

export const modes = {
  essential: ["core"],
  professional: ["core", "product", "review", "browser", "agents"],
  complete: [
    "core",
    "product",
    "review",
    "browser",
    "agents",
    "performance",
    "continuity",
    "design",
    "maintenance",
  ],
};
const normalize = (text) => text.replaceAll("\r\n", "\n");
const profiles = ".agentdevstack/profile.json";
const manifest = ".agentdevstack/managed.json";
const hash = (text) => createHash("sha256").update(text).digest("hex");
const json = (data) => JSON.stringify(data, null, 2) + "\n";
const parse = (text) =>
  text === null ? null : JSON.parse(text.replace(/^\uFEFF/, ""));

export function read(root, name) {
  let file = root;
  for (const part of name.split("/")) {
    file = path.join(file, part);
    const info = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!info) return null;
    if (info.isSymbolicLink()) throw Error("Link recusado: " + file);
  }
  const data = fs.readFileSync(file);
  const text = data.toString();
  if (!Buffer.from(text).equals(data) || text.includes("\0"))
    throw Error("Exige UTF-8: " + name);
  return text;
}

function catalog(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => fs.existsSync(path.join(dir, n, "SKILL.md")));
}

export function doctor(root) {
  const pkg = parse(read(root, "package.json"));
  const scripts = Object.keys(pkg?.scripts ?? {});
  const files = fs.readdirSync(root);
  const ci = path.join(root, ".github", "workflows");
  const workflows = fs.existsSync(ci)
    ? fs.readdirSync(ci).filter((f) => /\.ya?ml$/.test(f))
    : [];
  const ciText = workflows
    .map((name) => read(root, ".github/workflows/" + name))
    .join("\n");
  const ciHints = ["knip", "playwright", "cypress"].filter(
    (tool) =>
      (pkg?.devDependencies?.[tool] ||
        pkg?.devDependencies?.["@" + tool + "/test"] ||
        files.includes(tool + ".json")) &&
      !ciText
        .split("\n")
        .some((line) => !line.trim().startsWith("#") && line.includes(tool)),
  );
  const skills = [
    ...new Set(
      [root, homedir()].flatMap((base) =>
        [".agents", ".claude", ".codex", ".opencode"].flatMap((folder) =>
          catalog(path.join(base, folder, "skills")),
        ),
      ),
    ),
  ];
  return {
    root,
    profile: parse(read(root, profiles)),
    scripts,
    workflows,
    ciHints,
    manifests: files.filter((f) =>
      /^(package.json|.*lock.*|pyproject.toml|requirements.txt|go.mod|Cargo.toml|.*\.csproj|pom.xml)$/.test(
        f,
      ),
    ),
    missing: pkg
      ? ["lint", "test", "typecheck", "build"].filter(
          (k) => !scripts.includes(k),
        )
      : [],
    browser: files.filter((f) => /^(playwright|cypress)\.config/.test(f)),
    skills: skills.length,
    skillNames: skills.sort(),
    note: "Inventário de nomes. Confirme no host os recursos ativos, integrações, comandos equivalentes e cobertura real.",
  };
}

export function settings(mode, options) {
  const modules =
    mode === "custom" ? ["core", ...(options.modules ?? [])] : modes[mode];
  if (
    !Array.isArray(modules) ||
    modules.some((m) => !modes.complete.includes(m))
  )
    throw Error("Perfil ou módulo inválido");
  const profile = { version: 1, mode, modules: [...new Set(modules)] };
  for (const [key, allowed] of Object.entries({
    budget: ["economic", "balanced", "quality"],
    autonomy: ["conservative", "responsible", "extended"],
    language: ["pt-BR", "en", "es"],
    communication: ["adaptive", "executive", "technical", "educational"],
    agents: ["auto", "limited", "off"],
    browser: ["auto", "request", "off"],
    product: ["mvp", "commercial", "internal", "critical"],
    experience: ["beginner", "intermediate", "advanced"],
  })) {
    if (options[key] !== undefined && !allowed.includes(options[key]))
      throw Error("Opção inválida: " + key);
    profile[key] = options[key];
  }
  return profile;
}

function entry(mode) {
  return [
    "<!-- agentdevstack:begin -->",
    "# AgentDevStack · " + mode,
    "Antes de agir, leia .agentdevstack/profile.json e .agentdevstack/workflow.md. Preserve instruções locais e acione skills pertinentes.",
    ...(mode === "complete" ? ["Em projeto existente, consulte o Project Onboarding em .agentdevstack/workflow.md. Retome pendências sem aprovar ou descartar o plano por conta própria."] : []),
    "Em pedido amplo, investigue, questione premissas e alinhe uma especificação antes de editar. Não repita perguntas já respondidas.",
    "Exija provas por revisão e bloqueie entrega com falha crítica até correção reverificada. Relate resultado simples, arquivos com links, testes e limites.",
    "<!-- agentdevstack:end -->",
    "",
  ].join("\n");
}

export function install(root, mode, apply = false, options = {}) {
  const remove = mode === "remove";
  const oldText = read(root, manifest);
  const previous = parse(oldText) ?? {};
  if (oldText !== null && previous.version !== 1)
    throw Error("Registro incompatível");
  const profile = remove ? null : settings(mode, options);
  const guide = (name) =>
    fs.readFileSync(
      new URL("../skill/references/" + name + ".md", import.meta.url),
      "utf8",
    );
  const desired = {
    "AGENTS.md": entry(mode),
    "CLAUDE.md": entry(mode),
    ".gitignore": "# agentdevstack:begin\n/.agentdevstack/state/\n# agentdevstack:end\n",
    [profiles]: json(profile),
    ".agentdevstack/workflow.md": guide("workflow"),
    ".agentdevstack/engineering.md": guide("engineering"),
  };
  if (
    oldText !== null &&
    Object.keys(desired).some(
      (name) => !Object.hasOwn(previous.files ?? {}, name),
    )
  )
    throw Error("Manifesto incompleto");
  const state = fs.lstatSync(path.join(root, ".agentdevstack", "state"), {
    throwIfNoEntry: false,
  });
  const next = { version: 1, files: {} };
  const changes = [];
  for (const [name, content] of Object.entries(desired)) {
    const before = read(root, name);
    const prior = previous.files?.[name];
    const managedBlock = !name.startsWith(".agentdevstack/");
    const bom = before?.startsWith("\uFEFF") ? "\uFEFF" : "";
    let rest = before?.slice(bom.length) ?? "";
    if (prior) {
      const prefix = managedBlock
        ? rest.match(
            name === ".gitignore"
              ? /^# agentdevstack:begin\r?\n\/\.agentdevstack\/state\/\r?\n# agentdevstack:end\r?\n/
              : /^<!-- agentdevstack:begin -->\r?\n[\s\S]*?<!-- agentdevstack:end -->\r?\n/,
          )?.[0]
        : rest;
      if (
        !prefix ||
        typeof prior.created !== "boolean" ||
        hash(normalize(prefix)) !== prior.hash
      )
        throw Error(
          "Edição local ou arquivo ausente, reconcilie antes: " + name,
        );
      rest = rest.slice(prefix.length);
    } else {
      if (remove) continue;
      if (name === ".gitignore" && normalize(rest).startsWith(content))
        rest = rest.replace(
          /^# agentdevstack:begin\r?\n\/\.agentdevstack\/state\/\r?\n# agentdevstack:end\r?\n/,
          "",
        );
      if ((!managedBlock && before !== null) || rest.includes("agentdevstack:begin"))
        throw Error("Conflito: " + name);
    }
    next.files[name] = {
      hash: hash(normalize(content)),
      created: prior?.created ?? before === null,
    };
    if (remove && state && name === ".gitignore") continue;
    const after = remove
      ? rest || !prior.created
        ? bom + rest
        : null
      : bom + content + rest;
    if (before !== after) changes.push({ name, before, after });
  }
  const after = remove ? null : json(next);
  if (after !== oldText)
    changes.push({ name: manifest, before: oldText, after });
  if (apply) commitChanges(root, changes);
  return changes.map(({ name }) => name);
}

export function commitChanges(root, changes) {
  function put(name, expected, value) {
    const file = path.join(root, name);
    if (read(root, name) !== expected)
      throw Error("Alteração concorrente: " + name);
    if (value === null) return fs.unlinkSync(file);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temp = file + "." + randomUUID();
    fs.writeFileSync(temp, value, {
      flag: "wx",
      mode: expected === null ? 0o600 : fs.statSync(file).mode,
    });
    try {
      fs.renameSync(temp, file);
    } finally {
      fs.rmSync(temp, { force: true });
    }
  }
  const applied = [];
  try {
    for (const change of changes) {
      put(change.name, change.before, change.after);
      applied.push(change);
    }
  } catch (error) {
    for (const c of applied.reverse()) put(c.name, c.after, c.before);
    throw error;
  }
}
