import { readdirSync } from "node:fs";
import { read, commitChanges } from "./setup.mjs";

const javascript = String.raw`import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

function* sources(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.') || ['node_modules','dist','build','coverage','vendor'].includes(item.name)) continue
    const path = join(dir, item.name)
    if (item.isDirectory()) yield* sources(path)
    if (item.isFile() && /\.[cm]?js$/.test(item.name)) yield path
  }
}

test('Sintaxe e espaços finais nos arquivos JavaScript', () => {
  const files = [...sources(process.cwd())]
  assert.ok(files.length, 'Adicione uma fonte JavaScript antes de validar')
  for (const file of files) {
    execFileSync(process.execPath, ['--check', file])
    assert.ok(!/[ \t]+$/m.test(readFileSync(file, 'utf8')), 'Espaço final em ' + file)
  }
})
`;

const python = String.raw`from pathlib import Path
from os import walk
import unittest


class SourceTests(unittest.TestCase):
    def test_sources(self):
        count = 0
        for root, dirs, files in walk(Path.cwd(), onerror=self.fail):
            dirs[:] = [d for d in dirs if not d.startswith(".") and d not in
                       {"venv", "build", "dist", "vendor", "node_modules", "__pycache__"}]
            for name in files:
                path = Path(root) / name
                if not name.endswith(".py") or name.startswith(".") or path.is_symlink():
                    continue
                count += 1
                with self.subTest(path=path):
                    data = path.read_bytes()
                    compile(data, str(path), "exec")
                    self.assertFalse(any(line.endswith((b" ", b"\t")) for line in data.splitlines()))
        self.assertGreater(count, 0, "Adicione uma fonte Python antes de validar")


if __name__ == "__main__":
    unittest.main()
`;

export function baselineSource(name) {
  if (name === ".agentdevstack/baseline.mjs") return javascript;
  if (name === ".agentdevstack/baseline.py") return python;
  throw Error("Controle desconhecido");
}

function skip(guidance) {
  return { changes: [], guidance };
}

export function bootstrap(root, args = []) {
  if (args.length && (args.length !== 1 || args[0] !== "--apply")) {
    throw Error("Uso: bootstrap [--apply]");
  }
  const files = readdirSync(root);
  const pkg = read(root, "package.json");
  const project = read(root, "pyproject.toml");
  const requirements = read(root, "requirements.txt");
  const isPython = project !== null || requirements !== null;
  if ((pkg !== null) === isPython) {
    return skip(
      "Escolha uma raiz com apenas package.json ou com pyproject.toml ou requirements.txt. Em projeto vazio confirme a linguagem e crie o manifesto primeiro.",
    );
  }

  const existing = files.some((name) =>
    /^(?:tests?|__tests__|test_.*|.*\.(?:test|spec)\..*|\.?eslint.*|biome\.jsonc?|tsconfig.*|vitest.*|jest.*|pytest.*|\.?ruff.*|tox\.ini|setup\.cfg|\.flake8)$/i.test(
      name,
    ),
  );
  if (isPython) {
    if (
      existing ||
      /\b(?:pytest|ruff|flake8|pylint|black|mypy|tox)\b/i.test(
        [project, requirements].join("\n"),
      )
    ) {
      return skip(
        "Revise os testes e ferramentas Python existentes. Acrescente a verificação ausente ao ambiente virtual e à suíte atual.",
      );
    }
  } else {
    const data = JSON.parse(pkg.replace(/^\uFEFF/, ""));
    const tools = Object.keys({
      ...data.dependencies,
      ...data.devDependencies,
    });
    if (
      existing ||
      data.workspaces ||
      data.eslintConfig ||
      data.jest ||
      Object.keys(data.scripts ?? {}).some((key) =>
        /^(lint|test|check)(:|$)/.test(key),
      ) ||
      tools.some((name) =>
        /eslint|biome|typescript|vitest|jest|mocha|ava$/.test(name),
      )
    ) {
      return skip(
        "Revise scripts, ferramentas e testes existentes. Integre o controle ausente ao pacote correto com o gerenciador local.",
      );
    }
  }

  const name = isPython ? ".agentdevstack/baseline.py" : ".agentdevstack/baseline.mjs";
  const after = baselineSource(name);
  const before = read(root, name);
  if (before !== null && before.replaceAll("\r\n", "\n") !== after) {
    throw Error("Preserve a personalização e revise manualmente " + name);
  }
  const changes = before === null ? [{ name, before, after }] : [];
  if (args.length) commitChanges(root, changes);
  return {
    changes: changes.map((change) => change.name),
    command: isPython ? ["python", "-I", name] : ["node", name],
    guidance:
      "Confira o arquivo e execute command na raiz. Acrescente testes do comportamento do produto e integre ao CI.",
  };
}
