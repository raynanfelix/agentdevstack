import { setTimeout as sleep } from "node:timers/promises";
import { queue } from "./queue.mjs";
import { dispatch } from "./dispatch.mjs";
import { read } from "./setup.mjs";

function scope(tasks) {
  return JSON.stringify(
    tasks.map(({ id, goal, paths, skills, risk, acceptance, deps }) => ({
      id,
      goal,
      paths,
      skills,
      risk,
      acceptance,
      deps,
    })),
  );
}

export async function watch(
  root,
  [slots, minutes, consent, model, ...extra],
  { launch = dispatch, pause = () => sleep(15000) } = {},
) {
  if (
    !/^[1-8]$/.test(slots) ||
    !/^\d+$/.test(minutes) ||
    +minutes < 1 ||
    +minutes > 2880 ||
    consent !== "--send" ||
    extra.length
  )
    throw Error("watch VAGAS MINUTOS --send [modelo-gratuito]");
  const profile = JSON.parse(read(root, ".agentdevstack/profile.json"));
  if (!profile?.modules.includes("continuity") || profile.agents === "off")
    throw Error("Continuidade ou agentes desativados");
  const until = Date.now() + Number(minutes) * 60000;
  const initial = scope(queue(root, ["list"]));
  const capacity = profile.agents === "limited" ? 1 : Number(slots);
  const stats = { dispatched: 0 };
  const stop = (reason) => ({ ...stats, reason });
  const guard = (tasks) => {
    if (Date.now() >= until) throw Error("Prazo encerrado antes da reserva");
    if (
      JSON.stringify(profile) !==
      JSON.stringify(JSON.parse(read(root, ".agentdevstack/profile.json")))
    )
      throw Error("Perfil alterado durante a execução");
    if (scope(tasks) !== initial) throw Error("Fila alterada antes da reserva");
  };
  while (Date.now() < until) {
    const tasks = queue(root, ["list"]);
    if (scope(tasks) !== initial) return stop("queue-changed");
    if (tasks.every((t) => t.status === "done")) return stop("complete");
    const active = tasks.filter((t) => t.status === "running").length;
    const ready = tasks.some(
      (t) =>
        t.status === "pending" &&
        t.deps.every((id) =>
          tasks.some((x) => x.id === id && x.status === "done"),
        ),
    );
    if (!active && !ready) return stop("blocked");
    if (active < capacity && ready) {
      const results = await launch(
        root,
        ["opencode", slots, "--send", model],
        undefined,
        guard,
      );
      stats.dispatched += results.length;
      if (results.some((t) => t.status === "blocked")) return stop("blocked");
    }
    await pause();
  }
  return stop("timeout");
}
