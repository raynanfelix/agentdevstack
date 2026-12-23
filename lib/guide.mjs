import { createInterface } from "node:readline";
import { modes, read, settings } from "./setup.mjs";

export const help = `AgentDevStack · Abra o terminal na pasta do projeto.
  guide       Configurar ou atualizar com perguntas e prévia
  doctor      Conferir o perfil e as ferramentas encontradas
  setup       Escolher essential, professional, complete ou custom
  update      Ver as mudanças da atualização deste projeto
  remove      Ver como retirar as instruções deste projeto
  onboard     Planejar melhorias no perfil completo
  queue       Ver e organizar tarefas
  gate        Conferir testes e revisão independente
Outros comandos: clients, inspect, bootstrap, run, browser, dispatch, monitor, watch, register.
Para começar, rode node "$HOME/.agentdevstack-cli/agentdevstack.mjs" guide
Ou abra seu assistente e peça “Use AgentDevStack para me guiar neste projeto”.`;

const profiles = {
  essential: "Essencial · regras de qualidade e segurança, menor consumo",
  professional: "Profissional · produto, revisão, navegador e equipe de agentes",
  complete: "Completo · tudo acima, desempenho, continuidade, design, manutenção e diagnóstico do projeto",
  custom: "Personalizado · escolha os recursos que quer ativar",
};
const features = {
  core: "Qualidade e segurança",
  product: "Planejar o produto",
  review: "Revisar mudanças",
  browser: "Testar a interface no navegador",
  agents: "Dividir tarefas entre agentes",
  performance: "Avaliar desempenho",
  continuity: "Retomar trabalhos longos",
  design: "Avaliar design e facilidade de uso",
  maintenance: "Planejar manutenção",
};

const choices = {
  budget: ["Consumo de IA", {economic:"Economizar", balanced:"Equilibrar", quality:"Priorizar qualidade"}],
  autonomy: ["Quando confirmar decisões?", {conservative:"Por etapa", responsible:"Uma vez por plano", extended:"Delegar dentro do escopo aprovado"}],
  language: ["Idioma das respostas do agente", {"pt-BR":"Português", en:"Inglês", es:"Espanhol"}],
  communication: ["Como explicar as mudanças?", {adaptive:"Adaptar ao assunto", executive:"Resumir o impacto", technical:"Incluir detalhes técnicos", educational:"Ensinar passo a passo"}],
  agents: ["Divisão das tarefas", {auto:"Automática", limited:"Uma missão por vez", off:"Sem delegação"}],
  browser: ["Testes no navegador", {auto:"Quando aplicáveis", request:"Perguntar antes", off:"Desativar"}],
  product: ["Tipo de projeto", {mvp:"Protótipo", commercial:"Produto comercial", internal:"Uso interno", critical:"Operação crítica"}],
  experience: ["Experiência com programação", {beginner:"Iniciante", intermediate:"Intermediária", advanced:"Avançada"}],
};

const cancel = Symbol("cancel");
function summary(profile) {
  console.log("\n" + profiles[profile.mode]);
  console.log("Recursos: " + profile.modules.map(key => features[key]).join(", "));
  for (const [key, [label, values]] of Object.entries(choices)) {
    if (profile[key] && (!["browser", "agents"].includes(key) || profile.modules.includes(key)))
      console.log(label + " — " + values[profile[key]]);
  }
}

export async function guide(root, run) {
  const original = read(root, ".agentdevstack/profile.json");
  const old = JSON.parse(original ?? "null");
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const input = lines[Symbol.asyncIterator]();
  async function ask(label) {
    process.stdout.write(label + " ");
    const line = await input.next();
    if (line.done || line.value.trim() === "0") throw cancel;
    return line.value.trim();
  }
  async function choose(label, values, multiple = false) {
    const keys = Object.keys(values);
    console.log("\n" + label);
    keys.forEach((key,i) => console.log("  " + (i + 1) + ". " + values[key]));
    for (;;) {
      const answer = await ask(multiple ? "Números separados por vírgula, por exemplo 1,3:" : "Digite o número:");
      const selected = multiple ? answer.split(",").map(s => s.trim()) : [answer];
      if (selected.every(n => /^[1-9]$/.test(n) && Number(n) <= keys.length)) {
        const result = selected.map(n => keys[Number(n)-1]);
        return multiple ? [...new Set(result)] : result[0];
      }
      console.log("Escolha inválida. Use os números da lista ou 0 para sair.");
    }
  }
  try {
    console.log("Projeto: " + root + "\nDigite 0 para sair sem salvar.");
    let update = false;
    if (old) {
      console.log("Configuração atual");
      summary(old);
      update = await choose("O que deseja fazer?", {
        keep:"Atualizar este projeto mantendo as escolhas", edit:"Trocar perfil ou preferências",
      }) === "keep";
    }
    const mode = update ? old.mode : await choose("Quanto apoio você quer?", profiles);
    const options = {...old};
    if (!update && mode === "custom") {
      const selectable = Object.fromEntries(modes.complete.slice(1).map(k => [k, features[k]]));
      options.modules = await choose("Qualidade e segurança já estão incluídas. O que mais deseja?", selectable, true);
    }
    const modules = settings(mode, options).modules;
    if (!update) {
      const advanced = await choose("Como configurar?", {
        simple:old ? "Manter preferências e usar recomendações nas opções novas" : "Usar recomendações com consumo moderado",
        detailed:"Escolher cada preferência",
      }) === "detailed";
      if (advanced) {
        for (const [key, [question, values]] of Object.entries(choices)) {
          if (["agents","browser"].includes(key) && !modules.includes(key)) continue;
          options[key] = await choose(question, values);
        }
      } else {
        options.language ??= "pt-BR";
        options.budget ??= "balanced";
        options.autonomy ??= "responsible";
        options.communication ??= "adaptive";
        if (modules.includes("agents")) options.agents ??= "limited";
        if (modules.includes("browser")) options.browser ??= "request";
      }
    }
    const profile = settings(mode, options);
    const args = update ? ["update"] : ["setup",mode];
    if (!update) {
      if (mode === "custom") args.push("modules=" + profile.modules.slice(1).join(","));
      for (const key of Object.keys(choices)) if (profile[key]) args.push(key + "=" + profile[key]);
    }
    summary(profile);
    const preview = await run(args);
    console.log(preview.length ? "Arquivos que serão criados ou atualizados:\n" + preview.join("\n") : "As instruções já estão atualizadas.");
    if (mode === "complete") console.log("Em projeto existente, o diagnóstico local também pode gravar um plano ou relatório. Melhorias exigem aprovação separada.");
    if ((await ask("Salvar nesta pasta? Digite sim para confirmar.")).toLowerCase() !== "sim") throw cancel;
    if (read(root, ".agentdevstack/profile.json") !== original ||
        JSON.stringify(await run(args)) !== JSON.stringify(preview))
      throw Error("A configuração mudou durante a confirmação. Abra o guia de novo para conferir a versão atual.");
    const result = await run([...args,"--apply"]);
    const info = result.onboarding;
    console.log(update ? "Projeto atualizado." : "Projeto configurado.");
    if (info?.status === "blocked") console.log("Diagnóstico bloqueado: " + info.reason);
    else if (info?.status === "awaiting-approval")
      console.log("Plano com " + info.findings.length + " propostas em .agentdevstack/state/onboarding/plan.md. Peça ao agente para explicá-lo antes de aprovar.");
    else if (info) console.log("Confira .agentdevstack/state/onboarding/report.md. Pendências: " + info.blockers.length);
    console.log("Abra uma conversa neste projeto e descreva o que quer construir ou melhorar.");
  } catch (error) {
    if (error !== cancel) throw error;
    console.log("Cancelado. Nenhuma alteração foi salva.");
  } finally {
    lines.close();
  }
}
