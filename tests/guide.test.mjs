import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

function session(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "guided setup "));
  t.after(() => fs.rmSync(cwd, {recursive:true, force:true}));
  const cli = fileURLToPath(new URL("../agentdevstack.mjs", import.meta.url));
  const run = (args, input="") => {
    const p = spawnSync(process.execPath,[cli,...args],{cwd, input, encoding:"utf8", timeout:20000});
    assert.equal(p.status, 0, p.stderr);
    return p.stdout;
  };
  const guide = (...lines) => run(["guide"], lines.join("\n")+"\n");
  const profile = () => JSON.parse(fs.readFileSync(path.join(cwd,".agentdevstack/profile.json")));
  return {cwd, run, guide, profile};
}

test("help, bad choices, cancel and closing input do not write", t=>{
  const {cwd,run,guide} = session(t);
  assert.match(run([]), /guide/);
  assert.match(run(["--help"]), /guide/);
  assert.match(guide("99","0"), /inválida/i);
  assert.match(guide("2",""), /cancelad/i);
  assert.match(guide("2","1","não"), /cancelad/i);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("recommended settings are previewed, applied and retained on update", t=>{
  const {guide,profile,run} = session(t);
  const output = guide("2","1","sim");
  assert.match(output,/AGENTS.md/);
  assert.match(output,/configurado/i);
  const first = profile();
  assert.equal(first.mode,"professional");
  assert.equal(first.browser,"request");
  assert.equal(first.agents,"limited");
  assert.equal(first.autonomy,"responsible");
  assert.match(guide("1","sim"),/atualizado/i);
  assert.deepEqual(profile(),first);
  assert.deepEqual(JSON.parse(run(["update"])),[]);
});

test("complete setup shows the real plan and never silently approves it", t=>{
  const {cwd,guide} = session(t);
  fs.writeFileSync(path.join(cwd,"package.json"),"{}");
  assert.match(guide("3","1","sim"), /plan.md/);
  const state = path.join(cwd,".agentdevstack/state/onboarding");
  assert.ok(fs.existsSync(path.join(state,"plan.md")));
  assert.ok(!fs.existsSync(path.join(state,"approved.json")));
});

test("custom module choices and explicit advanced preferences survive", t=>{
  const {guide,profile} = session(t);
  guide("4","1,2,3,4","2","1","2","2","3","2","1","2","1","sim");
  const saved = profile();
  assert.deepEqual(saved.modules,["core","product","review","browser","agents"]);
  assert.equal(saved.language,"en");
  assert.equal(saved.budget,"economic");
  assert.equal(saved.communication,"technical");
  assert.equal(saved.experience,"beginner");
});

test("moving from Essential to Complete gives new tools conservative defaults", t => {
  const {guide,profile} = session(t);
  guide("1","1","sim");
  guide("2","3","1","sim");
  assert.equal(profile().mode,"complete");
  assert.equal(profile().agents,"limited");
  assert.equal(profile().browser,"request");
});

test("profile changed while awaiting confirmation is preserved", async t => {
  const {cwd,guide,profile} = session(t);
  guide("1","1","sim");
  const {spawn} = await import("node:child_process");
  const cli = fileURLToPath(new URL("../agentdevstack.mjs", import.meta.url));
  const child = spawn(process.execPath,[cli,"guide"],{cwd, timeout:20000});
  let output = "", error = "", answered = false;
  child.stdout.on("data", data => {
    output += data;
    if (!answered && output.includes("Salvar nesta pasta")) {
      answered = true;
      fs.writeFileSync(path.join(cwd,".agentdevstack/profile.json"),
        JSON.stringify({...profile(), language:"es"}));
      child.stdin.end("sim\n");
    }
  });
  child.stderr.on("data", data => { error += data; });
  child.stdin.write("1\n");
  const [status] = await (await import("node:events")).once(child,"close");
  assert.equal(status,1);
  assert.match(error,/mudou durante/);
  assert.equal(profile().language,"es");
});
