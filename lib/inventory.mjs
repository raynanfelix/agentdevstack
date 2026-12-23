import fs from "node:fs";
import path from "node:path";

const excluded = new Set([
  ".git", ".agentdevstack", ".next", ".nuxt", ".venv", ".cache", ".turbo",
  "venv", "__pycache__", "node_modules", "dist", "build", "target", "coverage", "vendor",
]);
const stacks = {
  "Node.js": /^(package\.json|.*\.[cm]?jsx?)$/,
  TypeScript: /^(tsconfig\.json|.*\.[cm]?tsx?)$/,
  Python: /^(pyproject\.toml|requirements.*\.txt|.*\.py|Pipfile)$/,
  Go: /^(go\.mod|.*\.go)$/,
  Rust: /^(Cargo\.toml|.*\.rs)$/,
  JVM: /^(pom\.xml|build\.gradle(?:\.kts)?|.*\.(?:kt|java))$/,
  ".NET": /\.(?:csproj|cs|fsproj|fs)$/,
  PHP: /^(composer\.json|.*\.php)$/,
  Ruby: /^(Gemfile|.*\.rb)$/,
  Web: /\.(?:html|vue|svelte|astro)$/,
  Mobile: /\.(?:swift|dart)$/,
};

function scan(root, notes) {
  const files = new Set();
  let budget = 20000;
  function visit(folder, depth) {
    if (depth > 12) return notes.add("Inventário parcial por limite de profundidade.");
    const handle = fs.opendirSync(path.join(root, folder));
    try {
      for (let item; (item = handle.readSync());) {
        if (--budget < 0) {
          notes.add("Inventário parcial por limite de 20.000 entradas.");
          break;
        }
        if (excluded.has(item.name)) continue;
        const name = folder + item.name;
        if (item.isSymbolicLink()) notes.add("Links simbólicos foram ignorados.");
        else if (item.isDirectory()) visit(name + "/", depth + 1);
        else if (item.isFile()) files.add(name);
      }
    } finally {
      handle.closeSync();
    }
  }
  visit("", 0);
  return files;
}

export function inventory(root) {
  if (fs.lstatSync(root).isSymbolicLink()) throw Error("Link recusado na raiz");
  const notes = new Set([
    "Sinais estáticos não comprovam execução, cobertura, segurança ou ausência de falhas.",
    "Scripts e dependências diretas são resumidos a partir do package.json da raiz. Revise subprojetos separadamente.",
  ]);
  const files = scan(root, notes);
  const names = [...files].sort();
  const bases = names.map(name => name.split("/").at(-1));
  function config(name) {
    if (!files.has(name)) return "";
    const file = path.join(root, name);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 512 * 1024) {
      notes.add(name + " ignorado por tipo ou tamanho acima de 512 KiB.");
      return "";
    }
    return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  }
  let pkg = {};
  if (files.has("package.json")) {
    try {
      const value = JSON.parse(config("package.json"));
      if (!value || Array.isArray(value) || typeof value !== "object") throw Error();
      pkg = value;
    } catch {
      notes.add("Não foi possível interpretar package.json.");
    }
  }
  const has = pattern => bases.some(base => pattern.test(base));
  const stack = Object.keys(stacks).filter(key => has(stacks[key]));
  const manifests = bases.filter(base => /^(package\.json|pyproject\.toml|requirements.*\.txt|Gemfile|Pipfile|composer\.json|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(?:\.kts)?|.*\.csproj)$/.test(base)).length;
  const architecture = {
    stacks: stack,
    workspaces: Boolean(pkg.workspaces || files.has("pnpm-workspace.yaml")),
    layers: ["src", "apps", "packages", "app", "api", "server", "lib", "migrations", "tests"]
      .filter(layer => names.some(name => name.startsWith(layer + "/"))),
    documented: has(/^architecture\.md$/i),
  };
  const rootNodeLocks = ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb", "bun.lock"];
  const dependencies = {
    manifests,
    direct: Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies }).length,
    locks: [...new Set(bases.filter(base =>
      /^(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|uv\.lock|poetry\.lock|Pipfile\.lock|Gemfile\.lock|go\.sum|composer\.lock|Cargo\.lock)$/.test(base)))].sort(),
  };
  const py = ["pyproject.toml", "requirements.txt", "setup.cfg"]
    .map(config).join("\n").replace(/#.*$/gm, "");
  const script = key => typeof pkg.scripts?.[key] === "string" &&
    Boolean(pkg.scripts[key].trim()) && !/no test specified/i.test(pkg.scripts[key]);
  const env = names.filter(name => /(^|\/)\.env(?:\.(?!example$|sample$|template$).+)?$/.test(name));
  const ignored = new Set(config(".gitignore").split(/\r?\n/).map(line => line.trim()));
  const controls = {
    tests: script("test") || has(/(?:\.(test|spec)\.[cm]?[jt]sx?$|^test_.*\.py$|_test\.(py|go)$|Test\.java$)/),
    lint: script("lint") || has(/^(eslint\.config\..+|\.eslintrc.*|biome\.jsonc?|\.?ruff\.toml)$/) ||
      /\b(ruff|flake8|pylint)\b/i.test(py),
    typecheck: script("typecheck") || script("type-check"),
    build: script("build"),
    envIgnore: env.length > 0 && env.every(name => {
      const base = name.split("/").at(-1);
      const prefix = base === ".env" ? ".env" : ".env.*";
      return [base, prefix, ".env*"].some(pattern =>
        ignored.has(pattern) || (base === name && ignored.has("/" + pattern)));
    }),
    securityPolicy: has(/^security\.md$/i),
  };
  if (env.length) notes.add("Regras simples de .gitignore são sinais. Confirme exceções e arquivos rastreados.");
  const findings = [];
  function add(id, priority, risk, effort, title, scope, acceptance) {
    if (fs.lstatSync(path.join(root, scope), { throwIfNoEntry: false })?.isSymbolicLink()) {
      notes.add("Revisão manual necessária por link no escopo " + scope);
      return;
    }
    findings.push({ id, priority, risk, cost: "local", effort, title, scope, acceptance });
  }
  const existing = stack.length > 0 || has(/\.(?:sql|exs?|scala|lua|sh|zig|c|cpp|h)$/);
  if (existing) {
    if (!controls.envIgnore && env.length)
      add("env", "P1", "high", "S", "Revisar proteção dos arquivos de ambiente", ".gitignore",
        "Confirmar exclusão dos arquivos locais e verificar rastreamento sem revelar valores.");
    if (!controls.tests)
      add("tests", "P1", "high", "M", "Confirmar ou criar teste de regressão de um fluxo central", "tests",
        "Mostrar falha reproduzível e execução aprovada sem dados reais.");
    if (!controls.securityPolicy)
      add("review", "P2", "medium", "M", "Definir revisão defensiva para os fluxos críticos", "SECURITY.md",
        "Documentar limites de acesso e comprovar os controles com testes negativos em dados sintéticos.");
    if (dependencies.direct && !rootNodeLocks.some(name => files.has(name)))
      add("dependencies", "P2", "medium", "M", "Verificar reprodutibilidade das dependências", "package.json",
        "Confirmar gerenciador e estratégia de versões. Solicitar ajuste de escopo para o lockfile correto.");
    if (stack.includes("TypeScript") && !controls.typecheck)
      add("typecheck", "P2", "medium", "S", "Confirmar verificação de tipos", "package.json",
        "Comprovar o comando de tipos da stack sem emissão de artefatos.");
    if (!controls.lint)
      add("lint", "P2", "medium", "M", "Identificar ou configurar análise estática local",
        files.has("package.json") ? "package.json" : stack.includes("Python") ? "pyproject.toml" : "CONTRIBUTING.md",
        "Registrar o comando local e seu resultado sem desativar regras.");
    if (!architecture.documented)
      add("architecture", "P3", "low", "S", "Mapear módulos e fronteiras de confiança", "ARCHITECTURE.md",
        "Descrever responsabilidades, entradas, persistência e integrações com referências verificáveis.");
  }
  return { existing, architecture, dependencies, controls, limitations: [...notes].sort(), findings };
}
