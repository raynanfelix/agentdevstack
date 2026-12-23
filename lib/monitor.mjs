import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { inspect } from "./inspect.mjs";
import { read } from "./setup.mjs";
import { queue } from "./queue.mjs";

export async function monitor(
  root,
  [kind, count, seconds, number, ...extra],
  { pause = sleep, readStatus = inspect } = {},
) {
  if (
    extra.length ||
    !(
      (kind === "health" && number === undefined) ||
      (kind === "pr" && /^[1-9]\d*$/.test(number))
    ) ||
    !/^\d+$/.test(count) ||
    +count < 1 ||
    +count > 2880 ||
    !/^\d+$/.test(seconds) ||
    +seconds < 60 ||
    +seconds > 86400
  )
    throw Error(
      "monitor health REPETIÇÕES SEGUNDOS | monitor pr REPETIÇÕES SEGUNDOS NÚMERO",
    );
  const reports = [];
  for (let i = 0; i < Number(count); i++) {
    if (i) await pause(1000 * Number(seconds));
    const profile = JSON.parse(read(root, ".agentdevstack/profile.json"));
    if (!profile?.modules.includes("maintenance"))
      throw Error("Manutenção desativada");
    const report = await readStatus(
      root,
      kind === "pr" ? [kind, number] : [kind],
    );
    queue(root, ["list"]);
    const file = ".agentdevstack/state/" + kind + "-" + randomUUID() + ".json";
    writeFileSync(
      join(root, file),
      JSON.stringify({ ...report, at: new Date().toISOString() }),
      { flag: "wx", mode: 0o600 },
    );
    reports.push(file);
    if (report.blockers?.length) return { reports, reason: "blocked" };
  }
  return { reports, reason: "complete" };
}
