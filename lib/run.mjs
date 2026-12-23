import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { gate } from "./gate.mjs";
import { read } from "./setup.mjs";

export function verifyScripts(root, [author, ...names]) {
  const pkg = JSON.parse(read(root, "package.json"));
  if (
    !/^[\w][\w.@-]{0,100}$/.test(author ?? "") ||
    !names.length ||
    names.some(
      (n) => !/^\w[\w:-]*$/.test(n) || !Object.hasOwn(pkg?.scripts ?? {}, n),
    )
  )
    throw Error("Use run AUTOR SCRIPT [SCRIPT...] com scripts npm existentes");
  const before = gate(root, ["snapshot"]);
  const details = [];
  gate(root, ["invalidate"]);
  for (const name of names) {
    const start = Date.now();
    const windows = process.platform === "win32";
    const bin = windows ? process.execPath : "npm";
    const args = windows
      ? [
          path.join(
            path.dirname(process.execPath),
            "node_modules/npm/bin/npm-cli.js",
          ),
        ]
      : [];
    execFileSync(bin, [...args, "run", name], {
      cwd: root,
      stdio: "inherit",
      timeout: 1800000,
    });
    details.push({ script: name, exit: 0, elapsedMs: Date.now() - start });
  }
  const artifact = ".agentdevstack/state/" + randomUUID() + ".json";
  fs.writeFileSync(
    path.join(root, artifact),
    JSON.stringify({
      ...before,
      action: "verify",
      args: [author],
      result: "pass",
      details: JSON.stringify(details),
    }),
    { flag: "wx", mode: 0o600 },
  );
  return gate(root, ["verify", author, artifact]);
}
