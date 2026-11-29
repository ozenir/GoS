/**
 * Junta aulas prontas num único fundamento da biblioteca (ex.: Leis de Newton =
 * leis de Newton + polias + força elástica), sem reescrever o conteúdo:
 * - aula: as partes entram em sequência; da 2ª parte em diante os ids ganham
 *   um prefixo ("b-", "c-"...) para não colidir;
 * - lista de questões: cada lista vira um bloco (abertura, 6 questões, macetes)
 *   e as questões são renumeradas em sequência (o 2º bloco vai de 7 a 12).
 */
import type { LessonContentInput } from "@qi/shared";

type Content = LessonContentInput;
type Steps = Content["steps"];
type AnyObj = Record<string, unknown>;

/** Troca todos os ids (etapas, elementos, rascunhos) e as referências a eles. */
function renameIds(steps: Steps, ren: (id: string) => string): Steps {
  const leaf = (el: AnyObj): AnyObj => {
    const out: AnyObj = { ...el, id: ren(el.id as string) };
    if (el.type === "connector") Object.assign(out, { from: ren(el.from as string), to: ren(el.to as string) });
    if (el.type === "row") out.columns = (el.columns as AnyObj[]).map((c) => ({ ...c, elements: (c.elements as AnyObj[]).map(leaf) }));
    return out;
  };
  const script = (s: unknown) => (s as { text: string; elements: string[] }[] | undefined)?.map((g) => ({ ...g, elements: g.elements.map(ren) }));
  const pad = (p: AnyObj): AnyObj => ({
    ...p,
    id: ren(p.id as string),
    anchor: p.anchor ? ren(p.anchor as string) : p.anchor,
    elements: (p.elements as AnyObj[]).map(leaf),
    script: script(p.script),
    ...(p.subpads ? { subpads: (p.subpads as AnyObj[]).map(pad) } : {}),
  });
  return steps.map((st) => ({
    ...st,
    id: ren(st.id),
    board: (st.board as unknown as AnyObj[]).map(leaf),
    script: script(st.script),
    scratchpads: (st.scratchpads as unknown as AnyObj[] | undefined)?.map(pad),
  })) as Steps;
}

const uniq = (xs: string[]) => [...new Set(xs)];

function mergePlan(parts: Content[], title: string, topic: string, steps: Steps, mistakes: Content["plan"]["commonMistakes"], finalAnswers: string[]): Content["plan"] {
  const [first] = parts;
  const multi = parts.length > 1;
  const labeled = (i: number, text: string) => (multi ? `(${parts[i].plan.title}) ${text}` : text);
  return {
    ...first.plan,
    title,
    topic,
    statement: parts.map((p, i) => labeled(i, p.plan.statement ?? "")).join("\n\n"),
    subtopics: uniq(parts.flatMap((p) => p.plan.subtopics)),
    learningObjective: parts.map((p) => p.plan.learningObjective).join(" "),
    prerequisites: uniq(parts.flatMap((p) => p.plan.prerequisites)),
    finalAnswer: finalAnswers.map((a, i) => labeled(i, a)).join(" "),
    estimatedMinutes: parts.reduce((s, p) => s + p.plan.estimatedMinutes, 0),
    commonMistakes: mistakes,
    siblingProblem: first.plan.siblingProblem,
  };
}

const PREFIX = (i: number) => (i === 0 ? "" : `${"abcdefgh"[i]}-`);

/** Aula de um fundamento a partir de uma ou mais aulas prontas. */
export function mergeLessons(title: string, topic: string, parts: Content[]): Content {
  if (parts.length === 1) return { ...parts[0], plan: { ...parts[0].plan, title, topic } };
  const steps: Steps = [];
  const mistakes: Content["plan"]["commonMistakes"] = [];
  parts.forEach((p, i) => {
    const ren = (id: string) => PREFIX(i) + id;
    const own = renameIds(p.steps, ren);
    if (i > 0 && own[0]) own[0] = { ...own[0], newPage: true };
    steps.push(...own);
    mistakes.push(...(p.plan.commonMistakes ?? []).map((m) => ({ ...m, stepId: ren(m.stepId) })));
  });
  return {
    plan: mergePlan(parts, title, topic, steps, mistakes, parts.map((p) => p.plan.finalAnswer)),
    steps,
    simulator: parts.find((p) => p.simulator)?.simulator ?? null,
  };
}

/** Lista de questões de um fundamento: cada lista pronta vira um bloco, questões renumeradas. */
export function mergeQuestionLists(title: string, topic: string, parts: Content[]): Content {
  if (parts.length === 1) return { ...parts[0], plan: { ...parts[0].plan, title, topic } };
  const steps: Steps = [];
  const mistakes: Content["plan"]["commonMistakes"] = [];
  const answers: string[] = [];
  let offset = 0;
  parts.forEach((p, i) => {
    const shift = offset;
    const num = (n: string) => String(Number(n) + shift);
    // q3b → q9b; ids que não são de questão (abertura, macetes) ganham o prefixo do bloco
    const ren = (id: string) => (/^q\d+/.test(id) ? id.replace(/^q(\d+)/, (_, n: string) => `q${num(n)}`) : PREFIX(i) + id);
    const own = renameIds(p.steps, ren).map((st) => {
      const relabel = (s: string) => s.replace(/^(Questão |Resolução da questão |Ler e interpretar a questão |Resolver a questão )(\d+)/, (_, a: string, n: string) => a + num(n));
      const board = (st.board as unknown as AnyObj[]).map((el) => {
        if (el.type === "text" && typeof el.content === "string") return { ...el, content: relabel(el.content) };
        if (el.type === "result" && typeof el.label === "string") return { ...el, label: relabel(el.label) };
        // tabela da abertura: a coluna "#" segue a numeração da lista inteira
        if (el.type === "table" && Array.isArray(el.rows) && (el.headers as string[])[0] === "#") return { ...el, rows: (el.rows as string[][]).map(([n, ...rest]) => [num(n), ...rest]) };
        return el;
      });
      const block = st.id === ren("intro") || st.id === ren("fim");
      return { ...st, title: block ? `${st.title} (bloco ${i + 1})` : relabel(st.title), goal: relabel(st.goal), board: board as unknown as typeof st.board };
    });
    if (i > 0 && own[0]) own[0] = { ...own[0], newPage: true };
    steps.push(...own);
    mistakes.push(...(p.plan.commonMistakes ?? []).map((m) => ({ ...m, stepId: ren(m.stepId) })));
    // gabarito "1-D (2); 2-B ..." com a numeração da lista inteira
    answers.push(p.plan.finalAnswer.replace(/(^|;\s*)(\d+)(?=\s*[-:])/g, (_, sep: string, n: string) => sep + num(n)));
    offset += p.steps.filter((st) => /^q\d+b$/.test(st.id)).length;
  });
  return {
    plan: mergePlan(parts, title, topic, steps, mistakes, answers),
    steps,
    simulator: parts.find((p) => p.simulator)?.simulator ?? null,
  };
}
