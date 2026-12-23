import { isDeepStrictEqual } from "node:util";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { baselineSource, bootstrap } from "./bootstrap.mjs";
import { read } from "./setup.mjs";

function pythonOutsideProject(root) {
  const base = fs.realpathSync(root);
  const names = process.platform === "win32" ? ["python.exe", "python3.exe"] : ["python3", "python"];
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    if (!path.isAbsolute(dir)) continue;
    for (const name of names) {
      const file = path.join(dir, name);
      if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) continue;
      const real = fs.realpathSync(file);
      const rel = path.relative(base, real);
      if (path.isAbsolute(rel) || rel.startsWith(".." + path.sep)) return real;
    }
  }
}


const manifestCommand = ["internal", "node-manifest"];
const templates = [
  ["node", ".agentdevstack/baseline.mjs"],
  ["python", "-I", ".agentdevstack/baseline.py"],
];
const sections = ["dependencies", "devDependencies"];
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);

function parseObject(text) {
  try {
    const value = JSON.parse(text.replace(/^\uFEFF/, ""));
    return record(value) ? value : null;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return null;
  }
}

function validManifest(pkg) {
  return pkg && sections.every(key => !Object.hasOwn(pkg, key) ||
    (record(pkg[key]) && Object.values(pkg[key]).every(value => typeof value === "string")));
}

function manifestCheck(root, pkg, apply) {
  const result = (pass, guidance) => ({
    command: [...manifestCommand],
    changes: [],
    status: !apply ? "pending" : pass ? "passed" : "failed",
    guidance: guidance + " Os scripts do projeto não foram executados.",
  });
  if (!validManifest(pkg))
    return result(false, "Revise o JSON e as declarações de dependências em package.json.");
  const text = read(root, "package-lock.json");
  let scope = "package.json";
  if (text !== null) {
    const lock = parseObject(text);
    if (!lock) return result(false, "JSON inválido em package-lock.json.");
    scope += " e package-lock.json";
    const rootPackage = lock.packages?.[""];
    if ([2, 3].includes(lock.lockfileVersion) && record(rootPackage)) {
      for (const key of sections) {
        if (!isDeepStrictEqual(pkg[key] ?? {}, rootPackage[key] ?? {}))
          return result(false, "Divergência em " + key + " entre package.json e a raiz de package-lock.json.");
      }
      scope += " com comparação das declarações da raiz";
    } else {
      scope += " sem comparação de versões (raiz npm v2/v3 indisponível)";
    }
  }
  return result(true, (apply ? "Verificação local concluída em " : "Verificação prevista em ") + scope + ".");
}

function select(root, apply, approvedCommand) {
  if (approvedCommand !== undefined && !isDeepStrictEqual(approvedCommand, manifestCommand)) {
    const command = templates.find(candidate => isDeepStrictEqual(candidate, approvedCommand));
    if (!command) throw Error("Controle de reteste desconhecido");
    return { status: "pending", command: [...command], changes: [], guidance: "Revalidar controle aprovado." };
  }
  const text = read(root, "package.json");
  const pkg = text === null ? null : parseObject(text);
  if (approvedCommand || (text !== null && !validManifest(pkg)))
    return manifestCheck(root, pkg, apply);
  const proposed = bootstrap(root, apply ? ["--apply"] : []);
  if (!proposed.command && pkg) return manifestCheck(root, pkg, apply);
  return { status: "pending", command: null, ...proposed };
}

export function checks(root, apply = false, approvedCommand) {
  if (fs.lstatSync(root).isSymbolicLink()) throw Error("Link recusado na raiz");
  const result = select(root, apply, approvedCommand);
  const { changes, command } = result;
  if (!command || command[0] === "internal") return result;

  const file = command.at(-1);
  const source = baselineSource(file);
  if ((apply || changes.length === 0) && read(root, file) !== source)
    throw Error("Controle editado: " + file);
  if (!apply) return result;

  const js = file.endsWith(".mjs");
  const bin = js ? process.execPath : pythonOutsideProject(root);
  if (!bin) return { ...result, guidance: "Python indisponível fora do projeto." };
  // Run the trusted template in memory, never a project entry point or a mutable file.
  const args = js ? ["--input-type=module", "-"] : ["-I", "-S", "-X", "utf8", "-"];
  const run = spawnSync(bin, args, {
    cwd: root,
    input: source,
    stdio: ["pipe", "ignore", "ignore"],
    env: process.platform === "win32" ? { SystemRoot: process.env.SystemRoot } : {},
    windowsHide: true,
    timeout: 30000,
    killSignal: "SIGKILL",
  });
  const passed = !run.error && run.status === 0;
  return {
    ...result,
    status: passed ? "passed" : "failed",
    guidance: passed
      ? "Sintaxe e espaços finais conferidos. Testes de comportamento continuam necessários."
      : run.error?.code === "ETIMEDOUT"
        ? "Controle interrompido após 30 segundos."
        : "Controle local falhou. Revise o ambiente e a sintaxe dos arquivos.",
  };
}
