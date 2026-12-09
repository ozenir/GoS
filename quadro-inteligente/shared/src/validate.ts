/**
 * Validação semântica de uma aula (além do formato garantido pelo Zod):
 * ids únicos, referências válidas, expressões de gráficos e coerência de
 * diagramas. Retorna a lista de problemas encontrados, em português, para
 * que o backend possa pedir uma correção à IA.
 */
import { checkExpression } from "./mathExpr.ts";
import { subpadsOf, type AnyScratchpad, type BoardEl, type LeafEl, type LessonContent, type LessonSimulator, type Scratchpad, type Step } from "./schema.ts";
import { SIM_SPECS, simParamProblems, simValues } from "./simulators.ts";

export interface LatexChecker { (latex: string, displayMode: boolean): string | null }

/** Extrai trechos $...$ de um texto com LaTeX inline. */
export function inlineMathParts(text: string): string[] {
  const parts: string[] = [];
  const re = /\$([^$]+)\$/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) parts.push(m[1]);
  return parts;
}

/** Todas as folhas de rascunho de uma etapa (incluindo sub-rascunhos), com a folha-mãe. */
export function allPads(step: Step): { pad: AnyScratchpad; parent: Scratchpad | null }[] {
  const out: { pad: AnyScratchpad; parent: Scratchpad | null }[] = [];
  for (const sp of step.scratchpads ?? []) {
    out.push({ pad: sp, parent: null });
    for (const sub of subpadsOf(sp)) out.push({ pad: sub, parent: sp });
  }
  return out;
}

export function forEachLeaf(board: BoardEl[], fn: (el: LeafEl | BoardEl) => void) {
  for (const el of board) {
    fn(el);
    if (el.type === "row") for (const c of el.columns) for (const leaf of c.elements) fn(leaf);
  }
}

function latexOf(el: LeafEl | BoardEl): { latex: string[]; inline: string[] } {
  const latex: string[] = [];
  const inline: string[] = [];
  switch (el.type) {
    case "text": inline.push(el.content); break;
    case "equation": latex.push(el.latex); el.marks.forEach((m) => inline.push(m.note)); break;
    case "derivation": el.lines.forEach((l) => { latex.push(l.latex); inline.push(l.annotation); }); break;
    case "list": inline.push(...el.items); break;
    case "matrix": el.rows.forEach((r) => latex.push(...r)); if (el.prefix) latex.push(el.prefix); break;
    case "table": inline.push(el.caption, ...el.headers, ...el.rows.flat()); break;
    case "graph": inline.push(el.caption, el.xLabel, el.yLabel, ...el.functions.map((f) => f.label), ...el.points.map((p) => p.label), ...el.segments.map((s) => s.label)); break;
    case "diagram":
      inline.push(el.caption);
      for (const s of el.shapes) {
        if ("label" in s) inline.push(s.label);
        if (s.kind === "label") inline.push(s.text);
        if (s.kind === "axes") inline.push(s.xLabel, s.yLabel);
      }
      break;
    case "result": if (el.latex) latex.push(el.latex); inline.push(el.text, el.label); break;
    case "note": inline.push(el.title, el.content); break;
    case "connector": inline.push(el.label); break;
    case "molecule": inline.push(el.caption); break;
  }
  return { latex, inline };
}

/** Caracteres que aparecem no quadro (comandos LaTeX, chaves e espaços não contam). */
export function visibleLength(text: string): number {
  return text.replace(/\$[^$]*\$/g, (m) => m.replace(/\\[a-zA-Z]+|[{}$\\^_ ]/g, "")).replace(/\s+/g, " ").trim().length;
}

/** Limites das regras de organização do quadro (ver prompt "Organização do quadro"). */
export const LAYOUT_LIMITS = { annotation: 60, shapeLabel: 28 } as const;

export function validateSteps(steps: Step[], checkLatex?: LatexChecker): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const stepIds = new Set<string>();
  steps.forEach((step, si) => {
    const where = `etapa ${si + 1} ("${step.title}")`;
    if (stepIds.has(step.id)) problems.push(`${where}: id de etapa duplicado "${step.id}".`);
    stepIds.add(step.id);
    if (step.board.length === 0 && step.script.length === 0) problems.push(`${where}: etapa vazia.`);
    if (step.script.length === 0) problems.push(`${where}: falta o roteiro do professor (script).`);
    forEachLeaf(step.board, (el) => {
      if (ids.has(el.id)) problems.push(`${where}: id de elemento duplicado "${el.id}".`);
      ids.add(el.id);
    });
    const boardLocal = new Set<string>();
    forEachLeaf(step.board, (el) => boardLocal.add(el.id));
    for (const { pad: sp, parent } of allPads(step)) {
      const label = `rascunho "${sp.title}"`;
      if (ids.has(sp.id)) problems.push(`${where}: id duplicado "${sp.id}" (${label}).`);
      ids.add(sp.id);
      const local = new Set<string>();
      for (const el of sp.elements) {
        if (ids.has(el.id)) problems.push(`${where}: id de elemento duplicado "${el.id}" (rascunho).`);
        ids.add(el.id);
        local.add(el.id);
      }
      if (sp.elements.length === 0) problems.push(`${where}: ${label} sem conteúdo.`);
      if (sp.script.length === 0) problems.push(`${where}: ${label} sem roteiro (script) para o professor falar enquanto a folha é escrita.`);
      for (const seg of sp.script) {
        for (const ref of seg.elements) if (!local.has(ref)) problems.push(`${where}: o roteiro do ${label} referencia "${ref}", que não existe nessa folha.`);
      }
      const cited = new Set(sp.script.flatMap((g) => g.elements));
      if (sp.script.length && sp.elements.some((el) => !cited.has(el.id))) problems.push(`${where}: no ${label}, todo elemento da folha deve ser citado em algum segmento do roteiro.`);
      const anchorScope = parent ? new Set(parent.elements.map((e) => e.id)) : boardLocal;
      if (sp.anchor && !anchorScope.has(sp.anchor)) problems.push(`${where}: ${label} ancorado em "${sp.anchor}", que não existe ${parent ? "na folha-mãe" : "no quadro desta etapa"}.`);
    }
  });
  const allIds = ids;
  steps.forEach((step, si) => {
    const where = `etapa ${si + 1}`;
    const local = new Set<string>();
    forEachLeaf(step.board, (el) => local.add(el.id));
    for (const seg of step.script) {
      for (const ref of seg.elements) {
        if (!local.has(ref)) problems.push(`${where}: o roteiro referencia "${ref}", que não existe nesta etapa.`);
      }
    }
    const checkEl = (el: LeafEl | BoardEl) => {
      if (el.type === "connector") {
        if (!allIds.has(el.from)) problems.push(`${where}: conector "${el.id}" aponta de "${el.from}", inexistente.`);
        if (!allIds.has(el.to)) problems.push(`${where}: conector "${el.id}" aponta para "${el.to}", inexistente.`);
      }
      if (el.type === "graph") {
        el.functions.forEach((f) => {
          const err = checkExpression(f.expr);
          if (err) problems.push(`${where}: gráfico "${el.id}", expressão "${f.expr}" inválida (${err}). Use sintaxe como "2*sin(x) + x^2".`);
        });
        if (el.xRange[0] >= el.xRange[1] || el.yRange[0] >= el.yRange[1]) problems.push(`${where}: gráfico "${el.id}" com intervalo inválido.`);
      }
      if (el.type === "diagram") {
        if (el.xRange[0] >= el.xRange[1] || el.yRange[0] >= el.yRange[1]) problems.push(`${where}: diagrama "${el.id}" com intervalo inválido.`);
        if (el.shapes.length === 0) problems.push(`${where}: diagrama "${el.id}" sem formas.`);
      }
      if (el.type === "molecule") {
        const atomIds = new Set(el.atoms.map((a) => a.id));
        if (el.atoms.length === 0) problems.push(`${where}: molécula "${el.id}" sem átomos.`);
        el.bonds.forEach((b) => {
          if (!atomIds.has(b.from) || !atomIds.has(b.to)) problems.push(`${where}: molécula "${el.id}" tem ligação com átomo inexistente (${b.from}–${b.to}).`);
        });
      }
      if (el.type === "derivation") {
        for (const l of el.lines) {
          if (visibleLength(l.annotation) > LAYOUT_LIMITS.annotation) problems.push(`${where}: derivação "${el.id}", anotação longa demais ("${l.annotation}"): até ~6 palavras (${LAYOUT_LIMITS.annotation} caracteres); a justificativa completa vai no roteiro.`);
        }
      }
      if (el.type === "diagram") {
        for (const sh of el.shapes) {
          if ((sh.kind === "vector" || sh.kind === "segment") && visibleLength(sh.label) > LAYOUT_LIMITS.shapeLabel) problems.push(`${where}: diagrama "${el.id}", rótulo de ${sh.kind === "vector" ? "vetor" : "segmento"} longo demais ("${sh.label}"): só o nome ou o módulo (até ${LAYOUT_LIMITS.shapeLabel} caracteres); explicações vão no roteiro ou na legenda.`);
        }
      }
      if (el.type === "row" && el.columns.length < 2) problems.push(`${where}: linha "${el.id}" precisa de pelo menos 2 colunas.`);
      if (checkLatex) {
        const { latex, inline } = latexOf(el);
        for (const l of latex) {
          const err = checkLatex(l, true);
          if (err) problems.push(`${where}: LaTeX inválido em "${el.id}": ${l} → ${err}`);
        }
        for (const t of inline) {
          for (const l of inlineMathParts(t)) {
            const err = checkLatex(l, false);
            if (err) problems.push(`${where}: LaTeX inline inválido em "${el.id}": ${l} → ${err}`);
          }
        }
      }
    };
    forEachLeaf(step.board, checkEl);
    const pads = allPads(step).map((p) => p.pad);
    pads.forEach((sp) => sp.elements.forEach(checkEl));
    if (checkLatex) {
      const texts = [
        ...step.script.flatMap((g) => [g.text, g.cue ?? ""]),
        ...step.studentQuestions.flatMap((q) => [q.question, q.answer]),
        ...pads.flatMap((sp) => [sp.title, ...sp.script.flatMap((g) => [g.text, g.cue ?? ""]), ...sp.studentQuestions.flatMap((q) => [q.question, q.answer])]),
      ];
      for (const t of texts) for (const l of inlineMathParts(t)) {
        const err = checkLatex(l, false);
        if (err) problems.push(`${where}: LaTeX inválido no roteiro: ${l} → ${err}`);
      }
    }
  });
  return problems;
}

export function validateLesson(content: LessonContent, checkLatex?: LatexChecker): string[] {
  const problems = validateSteps(content.steps, checkLatex);
  if (content.steps.length === 0) problems.unshift("A aula não possui etapas.");
  const stepIds = new Set(content.steps.map((s) => s.id));
  const mistakes = content.plan.commonMistakes ?? [];
  if (mistakes.length < 2) problems.push("plan.commonMistakes deve ter 2 ou 3 equívocos frequentes.");
  mistakes.forEach((m) => {
    if (m.stepId && !stepIds.has(m.stepId)) problems.push(`Erro frequente "${m.mistake}" aponta para a etapa "${m.stepId}", inexistente.`);
  });
  if (!content.plan.siblingProblem?.statement) problems.push("plan.siblingProblem.statement (problema irmão) está vazio.");
  if (content.simulator) problems.push(...validateSimulator(content.simulator, checkLatex));
  if (checkLatex) {
    const texts = [content.plan.statement, content.plan.siblingProblem?.statement ?? "", content.plan.siblingProblem?.answer ?? "", ...mistakes.flatMap((m) => [m.mistake, m.why, m.correction])];
    for (const t of texts) for (const l of inlineMathParts(t)) {
      const err = checkLatex(l, false);
      if (err) problems.push(`LaTeX inline inválido no plano: ${l} → ${err}`);
    }
  }
  return problems;
}

/** Coerência do simulador da aula: parâmetros do catálogo, dentro dos limites, experimentos completos. */
export function validateSimulator(sim: LessonSimulator, checkLatex?: LatexChecker): string[] {
  const problems: string[] = [];
  const spec = SIM_SPECS[sim.kind];
  if (!spec) return [`simulator.kind "${sim.kind}" não existe no catálogo.`];
  problems.push(...simParamProblems(sim.kind, sim.params, "simulator.params"));
  if (!sim.title.trim()) problems.push("simulator.title está vazio.");
  if (sim.experiments.length < 2) problems.push("simulator.experiments deve ter de 2 a 5 experimentos guiados.");
  const ids = new Set<string>();
  sim.experiments.forEach((ex, i) => {
    const where = `simulator.experiments[${i}] ("${ex.title}")`;
    if (ids.has(ex.id)) problems.push(`${where}: id repetido "${ex.id}".`);
    ids.add(ex.id);
    if (!ex.instruction.trim() || !ex.question.trim() || !ex.answer.trim()) problems.push(`${where}: preencha instruction, question e answer.`);
    problems.push(...simParamProblems(sim.kind, ex.params, where));
  });
  if (checkLatex) {
    const texts = [sim.title, sim.goal, ...sim.experiments.flatMap((e) => [e.title, e.instruction, e.question, e.answer]), ...sim.studentQuestions.flatMap((q) => [q.question, q.answer])];
    for (const t of texts) for (const l of inlineMathParts(t)) {
      const err = checkLatex(l, false);
      if (err) problems.push(`LaTeX inline inválido no simulador: ${l} → ${err}`);
    }
  }
  return problems;
}

/** Remove parâmetros desconhecidos e traz os valores para dentro dos limites. */
export function sanitizeSimulator(sim: LessonSimulator | null | undefined): LessonSimulator | null {
  if (!sim || !SIM_SPECS[sim.kind]) return null;
  const fix = (params: { key: string; value: number }[]) => {
    const keys = new Set(params.map((p) => p.key));
    const v = simValues(sim.kind, params);
    return Object.entries(v).filter(([k]) => keys.has(k)).map(([key, value]) => ({ key, value }));
  };
  return { ...sim, params: fix(sim.params), experiments: sim.experiments.map((e) => ({ ...e, params: fix(e.params) })) };
}

/**
 * Correções automáticas e não destrutivas: remove referências inexistentes
 * do roteiro e conectores quebrados. Usado como última linha de defesa
 * quando a IA não consegue corrigir os problemas.
 */
export function sanitizeLesson(content: LessonContent): LessonContent {
  const steps = sanitizeSteps(content.steps);
  const ids = new Set(steps.map((s) => s.id));
  return {
    ...content,
    plan: { ...content.plan, commonMistakes: (content.plan.commonMistakes ?? []).map((m) => (ids.has(m.stepId) ? m : { ...m, stepId: "" })) },
    steps,
    simulator: sanitizeSimulator(content.simulator),
  };
}

export function sanitizeSteps(steps: Step[]): Step[] {
  const all = new Set<string>();
  steps.forEach((s) => forEachLeaf(s.board, (el) => all.add(el.id)));
  return steps.map((step) => {
    const local = new Set<string>();
    forEachLeaf(step.board, (el) => local.add(el.id));
    return {
      ...step,
      board: step.board.filter((el) => el.type !== "connector" || (all.has(el.from) && all.has(el.to))),
      script: step.script.map((seg) => ({ ...seg, elements: seg.elements.filter((r) => local.has(r)) })),
      scratchpads: (step.scratchpads ?? [])
        .filter((sp) => sp.elements.length > 0)
        .map((sp) => ({
          ...sanitizePad(sp, local),
          subpads: subpadsOf(sp).filter((sub) => sub.elements.length > 0).map((sub) => sanitizePad(sub, new Set(sp.elements.map((e) => e.id)))),
        })),
    };
  });
}

function sanitizePad<P extends AnyScratchpad>(pad: P, anchorScope: Set<string>): P {
  const local = new Set(pad.elements.map((e) => e.id));
  return {
    ...pad,
    anchor: anchorScope.has(pad.anchor) ? pad.anchor : "",
    script: pad.script.map((seg) => ({ ...seg, elements: seg.elements.filter((r) => local.has(r)) })),
  };
}
