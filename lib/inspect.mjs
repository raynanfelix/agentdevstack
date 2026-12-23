import { openCodeExecutable } from "./dispatch.mjs";
import fs from "node:fs";
import path from "node:path";
import { homedir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

function local(root, name, directory = false) {
  let file = root;
  for (const part of name.split("/")) {
    file = path.join(file, part);
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return null;
    if (stat.isSymbolicLink()) throw Error("Link recusado na inspeção");
  }
  if (directory) return fs.readdirSync(file);
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024)
    throw Error("Arquivo irregular ou acima de 16 MiB");
  return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

function health(root) {
  const names = fs.readdirSync(root);
  const stacks = [],
    gaps = [],
    suggestions = [];
  function check(key, signal, tip) {
    if (!signal) {
      gaps.push(key);
      suggestions.push(tip);
    }
  }
  if (names.includes("package.json")) {
    stacks.push("javascript");
    let pkg;
    try {
      pkg = JSON.parse(local(root, "package.json"));
    } catch {
      throw Error("Não foi possível analisar package.json");
    }
    const scripts = pkg?.scripts ?? {};
    check(
      "javascript.lint",
      scripts.lint,
      "Conferir lint de JS/TS e registrar script lint.",
    );
    check(
      "javascript.test",
      scripts.test && !scripts.test.includes("no test specified"),
      "Definir testes JS/TS reproduzíveis.",
    );
    if (names.includes("tsconfig.json"))
      check(
        "javascript.typecheck",
        scripts.typecheck,
        "Confirmar checagem de tipos TypeScript.",
      );
    check(
      "javascript.build",
      scripts.build,
      "Confirmar se o projeto exige build.",
    );
  }
  if (
    names.some((n) =>
      /^(pyproject\.toml|requirements.*\.txt|setup\.py|setup\.cfg|Pipfile|pytest\.ini|.*\.py)$/.test(
        n,
      ),
    )
  ) {
    stacks.push("python");
    const config = ["pyproject.toml", "setup.cfg", "requirements.txt"]
      .map((n) => local(root, n))
      .join("\n")
      .replace(/#.*$/gm, "");
    check(
      "python.lint",
      /\b(ruff|flake8|pylint)\b/i.test(config) || names.includes("ruff.toml"),
      "Verificar lint Python com a ferramenta do projeto.",
    );
    check(
      "python.test",
      /\b(pytest|unittest)\b/.test(config) ||
        names.some((n) => /^(pytest\.ini|tests|test_.*\.py)$/.test(n)),
      "Localizar ou criar testes Python reproduzíveis.",
    );
  }
  if (!stacks.length)
    suggestions.push("Identificar a stack e os comandos reais manualmente.");
  const workflows = (local(root, ".github/workflows", true) ?? []).filter((n) =>
    /\.ya?ml$/.test(n),
  );
  const ci = workflows
    .map((n) => local(root, ".github/workflows/" + n))
    .join("\n")
    .replace(/#.*$/gm, "");
  if (workflows.length) {
    check(
      "ci.test",
      /\b(test|pytest|unittest|vitest|jest)\b/i.test(ci),
      "Confirmar execução dos testes na CI.",
    );
    check(
      "ci.lint",
      /\b(lint|eslint|ruff|flake8|pylint)\b/i.test(ci),
      "Confirmar lint na CI.",
    );
  }
  return {
    kind: "health",
    stacks,
    workflows,
    gaps,
    suggestions,
    executed: false,
  };
}

function binary(name) {
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    if (!path.isAbsolute(dir)) continue;
    for (const suffix of process.platform === "win32"
      ? [".exe", ".cmd", ".bat"]
      : [""]) {
      const file = path.join(dir, name + suffix);
      try {
        if (!fs.statSync(file).isFile()) continue;
        fs.accessSync(file, fs.constants.X_OK);
        return file;
      } catch {
        continue;
      }
    }
  }
}

function inventory(root, home) {
  const cli = Object.fromEntries(
    [
      "node",
      "npm",
      "pnpm",
      "yarn",
      "bun",
      "git",
      "gh",
      "python",
      "python3",
      "uv",
      "opencode",
      "codex",
      "claude",
      "docker",
    ].map((name) => [name, Boolean(binary(name))]),
  );
  const mcp = { configured: 0, disabled: 0, runtime: "unknown" };
  const sources = [],
    warnings = [],
    models = new Map();
  const configs = [
    [home, ".cache/opencode/models.json", true],
    [home, ".config/opencode/opencode.json"],
    [root, "opencode.json"],
    [root, ".opencode/opencode.json"],
    [root, ".mcp.json"],
  ];
  for (const [base, name, cache] of configs) {
    let data;
    try {
      const text = local(base, name);
      if (text === null) continue;
      data = JSON.parse(text);
      if (!data || typeof data !== "object") throw Error();
    } catch {
      warnings.push("Não foi possível ler " + name);
      continue;
    }
    sources.push(name);
    const servers = cache ? {} : (data.mcp ?? data.mcpServers ?? {});
    for (const server of Object.values(servers)) {
      mcp.configured++;
      if (
        server === false ||
        server?.enabled === false ||
        server?.disabled === true
      )
        mcp.disabled++;
    }
    const providers = cache
      ? { opencode: data.opencode }
      : (data.provider ?? data.providers ?? {});
    for (const [provider, item] of Object.entries(providers)) {
      for (const [model, entry] of Object.entries(item?.models ?? {})) {
        const id = provider + "/" + model;
        if (!/^[\w.:-]+\/[\w./:-]+$/.test(id)) continue;
        const cost = entry?.cost;
        models.set(id, cost?.input === 0 && cost.output === 0);
      }
    }
  }
  const ids = [...models.keys()].sort();
  return {
    kind: "tools",
    cli,
    sources,
    models: ids,
    freeCandidates: ids.filter((id) => models.get(id)),
    access: "unknown",
    mcp,
    warnings,
  };
}

async function execute(tool, args, root) {
  const file = tool === "opencode" ? openCodeExecutable() : binary(tool);
  if (!file || /\.(cmd|bat)$/i.test(file))
    throw Error("Executável indisponível: " + tool);
  try {
    const result = await promisify(execFile)(file, args, {
      cwd: root,
      timeout: 20000,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true,
      env: {
        ...process.env,
        GH_PROMPT_DISABLED: "1",
        GH_NO_UPDATE_NOTIFIER: "1",
        GH_PAGER: "",
        GH_DEBUG: "",
      },
    });
    return result.stdout;
  } catch {
    throw Error(
      "Falha de leitura com " +
        tool +
        ". Confira a origem, autenticação e conectividade.",
    );
  }
}

async function pullRequest(root, number, run) {
  if (!/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(+number))
    throw Error("Número de PR inválido");
  const url = (
    await run("git", ["config", "--local", "--get", "remote.origin.url"], root)
  ).trim();
  const repository = url.match(
    /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+\/[\w.-]+?)(?:\.git)?\/?$/i,
  )?.[1];
  if (!repository) throw Error("Exige origin de github.com sem credenciais");
  const fields =
    "number,headRefOid,state,isDraft,mergeStateStatus,reviewDecision,latestReviews,files,changedFiles,statusCheckRollup";
  async function view(fields) {
    const raw = await run(
      "gh",
      [
        "pr",
        "view",
        number,
        "--repo",
        "github.com/" + repository,
        "--json",
        fields,
      ],
      root,
    );
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw Error("Resposta inválida do gh");
    }
    if (data?.number !== +number || !/^[0-9a-f]{40}$/.test(data.headRefOid))
      throw Error("PR ou SHA inválido");
    return data;
  }
  const data = await view(fields);
  const head = data.headRefOid;
  if ((await view("number,headRefOid")).headRefOid !== head)
    throw Error("O HEAD mudou durante a consulta. Repita a inspeção.");
  const files = (data.files ?? []).map((f) => f.path);
  const checks = (data.statusCheckRollup ?? []).map((c) => ({
    name: c.name ?? c.context,
    status: c.status ?? c.state,
    conclusion: c.conclusion ?? c.state,
  }));
  const reviews = (data.latestReviews ?? []).map((r) => ({
    state: r.state,
    commit: r.commit?.oid ?? null,
  }));
  const blockers = [];
  if (
    data.state !== "OPEN" ||
    data.isDraft !== false ||
    data.mergeStateStatus !== "CLEAN"
  )
    blockers.push("state");
  if (
    !files.length ||
    files.length !== data.changedFiles ||
    files.some((f) => !f)
  )
    blockers.push("files");
  if (
    data.reviewDecision !== "APPROVED" ||
    !reviews.some((r) => r.state === "APPROVED" && r.commit === head) ||
    reviews.some((r) => r.state === "CHANGES_REQUESTED")
  )
    blockers.push("review");
  if (
    checks.some(
      (c) =>
        !["COMPLETED", "SUCCESS"].includes(c.status) ||
        c.conclusion !== "SUCCESS",
    )
  )
    blockers.push("checks");
  return {
    kind: "pr",
    assignment: {
      role: "independent-reviewer",
      repository,
      number: +number,
      head,
      command: "/agentdevstack-pr " + number,
      scope:
        "Revisar diff completo e testes contra a base. Revalidar SHA após a revisão. Somente leitura.",
    },
    repository,
    number: +number,
    head,
    files,
    checks,
    reviews,
    blockers,
    manualReviewRequired: true,
  };
}

export async function inspect(
  root,
  args,
  { home = homedir(), run = execute } = {},
) {
  if (args.length === 1 && args[0] === "mcp") {
    const raw = (
      await run("opencode", ["mcp", "list", "--standalone"], root)
    ).replace(/\x1b\[[0-9;]*m/g, "");
    const statuses = raw.split(/\r?\n/).map((line) =>
      line
        .trim()
        .match(
          /^[\w.-]+\s+(connected|disconnected)(?:\s+https?:\/\/\S+)?$/i,
        )?.[1]
        ?.toLowerCase(),
    );
    const connected = statuses.filter((value) => value === "connected").length;
    const disconnected = statuses.filter(
      (value) => value === "disconnected",
    ).length;
    const runtime = /^no mcp servers configured$/i.test(raw.trim())
      ? "empty"
      : connected + disconnected
        ? "reported"
        : "unknown";
    return { runtime, connected, disconnected };
  }
  if (args.length === 1 && args[0] === "health") return health(root);
  if (args.length === 1 && args[0] === "tools") return inventory(root, home);
  if (args.length === 2 && args[0] === "pr")
    return pullRequest(root, args[1], run);
  throw Error("Uso: inspect health | tools | mcp | pr NUMBER");
}
