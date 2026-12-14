/**
 * Verificador do método de aula (docs/METODO-DE-AULA.md).
 *
 * Toda aula escrita a partir de agora deve passar por `assertMetodo`.
 * Convenções de ids que ele usa:
 *   - `tN`  etapa "entender" de um tijolo/ideia; `tNp` a etapa "praticar" dele;
 *   - `eN`  abertura de encontro (revisão relâmpago);
 *   - no quadro do `tNp`: `tN-proc` (cartão do procedimento), `tN-fade`
 *     (apoio que diminui, terminando em "sem o cartão") e uma nota "Cuidado".
 */
import assert from "node:assert/strict";
import type { LessonContent, Step } from "@qi/shared";

const cues = (st: Step) => st.script.map((g) => g.cue ?? "").filter(Boolean);
const hasCue = (st: Step, start: string) => cues(st).some((c) => c.startsWith(start) || c.includes(start));
const notes = (st: Step) => st.board.filter((el) => el.type === "note") as { title: string; tone: string }[];
const leaves = (st: Step) => st.board.flatMap((el) => (el.type === "row" ? el.columns.flatMap((c) => c.elements) : [el]));

/** Títulos de nota que denunciam instrução ao professor no quadro. */
const TEACHER_ONLY = /Explique|Regra|E agora|Guarde|tipo de erro|professor|Orienta/i;

export function assertMetodo(c: LessonContent, label: string) {
  const byId = new Map(c.steps.map((s) => [s.id, s]));

  // 1. Quadro só para o aluno; orientação ao professor no roteiro, em ordem cronológica.
  for (const st of c.steps) {
    assert.equal(st.teacherNotes, "", `${label}/${st.id}: as notas viram orientações (cue) na ordem das falas`);
    assert.ok(cues(st).length > 0, `${label}/${st.id}: tem orientação pedagógica no roteiro`);
    assert.ok(!notes(st).some((n) => TEACHER_ONLY.test(n.title)), `${label}/${st.id}: sem instrução ao professor no quadro`);
  }

  // 2. Cada ideia nova: entender (tN) + praticar (tNp).
  const bricks = c.steps.filter((s) => /^t\d+$/.test(s.id));
  assert.ok(bricks.length > 0, `${label}: tem pelo menos um tijolo (tN)`);
  for (const st of bricks) {
    const id = st.id;
    assert.ok(notes(st).some((n) => n.title === "Para pensar"), `${label}/${id}: abre com pergunta de por quê`);
    assert.ok(hasCue(st, "Concreto antes do abstrato"), `${label}/${id}: experiência concreta antes da fórmula`);
    assert.ok(hasCue(st, "Checagem de entendimento"), `${label}/${id}: pergunta relâmpago (checagem de entendimento)`);
    assert.ok(hasCue(st, "Eu faço"), `${label}/${id}: exemplo resolvido pensando em voz alta`);
    assert.ok(st.scratchpads.length > 0, `${label}/${id}: a regra é derivada num rascunho`);

    const pr = byId.get(`${id}p`);
    assert.ok(pr, `${label}/${id}: tem a etapa de prática ${id}p`);
    assert.equal(c.steps.indexOf(pr!), c.steps.indexOf(st) + 1, `${label}/${id}p: vem logo depois de ${id}`);
    const el = leaves(pr!);
    assert.ok(el.some((e) => e.id === `${id}-proc` && e.type === "list"), `${label}/${id}p: cartão do procedimento`);
    const fade = el.find((e) => e.id === `${id}-fade`);
    assert.ok(fade && fade.type === "table" && fade.rows.length >= 4, `${label}/${id}p: apoio que diminui, com pelo menos 4 linhas`);
    if (fade?.type === "table") assert.equal(fade.rows.at(-1)![0], "sem o cartão", `${label}/${id}p: termina sem apoio`);
    assert.ok(notes(pr!).some((n) => n.tone === "warning"), `${label}/${id}p: cuidado com o erro comum`);
    for (const k of ["Cartão do procedimento", "Escada de dicas", "Corrija logo", "Autoexplicação"]) {
      assert.ok(hasCue(pr!, k), `${label}/${id}p: orientação "${k}"`);
    }
    assert.ok(c.plan.commonMistakes.some((m) => m.stepId === `${id}p`), `${label}/${id}p: erro frequente no painel`);
  }

  // 3. Encontros abertos com recuperação espaçada.
  for (const st of c.steps.filter((s) => /^e\d+$/.test(s.id))) {
    assert.ok(hasCue(st, "Recuperação espaçada"), `${label}/${st.id}: revisão relâmpago sem consulta`);
  }

  // 4. Fechamento: aluno resolve sozinho.
  assert.ok(c.steps.some((s) => /ticket de saída/i.test(s.title)), `${label}: termina com ticket de saída`);
  assert.ok(c.plan.siblingProblem.statement, `${label}: tem problema irmão para outro dia`);
}

/**
 * Variante "aula de exercícios" (docs/METODO-DE-AULA.md): além de tudo o que
 * `assertMetodo` pede,
 *   - exercícios resolvidos numerados de 1 a `resolved` no quadro (texto que
 *     começa com "Exercício resolvido N"), cada um com resolução passo a passo
 *     (uma derivação) e orientação de "Exercício resolvido comentado" ou "Eu faço";
 *   - etapas `xN` (exercício resolvido avulso) com item gêmeo para o aluno;
 *   - `challenges` desafios (`dN`), em que o quadro mostra só enunciado e
 *     figura — sem derivação, tabela, gabarito ou resultado — e a resolução
 *     completa fica SÓ no roteiro, com escada de dicas.
 */
export function assertExercicios(c: LessonContent, label: string, o: { resolved: number; challenges: number }) {
  assertMetodo(c, label);

  const texts = c.steps.flatMap((st) => leaves(st).filter((e) => e.type === "text").map((e) => ({ st, e: e as { id: string; content: string } })));
  for (let n = 1; n <= o.resolved; n++) {
    const hit = texts.filter(({ e }) => new RegExp(`^Exercício resolvido ${n}\\b`).test(e.content));
    assert.equal(hit.length, 1, `${label}: exercício resolvido ${n} aparece uma vez no quadro`);
    const st = hit[0].st;
    assert.ok(leaves(st).some((e) => e.type === "derivation"), `${label}/${st.id}: exercício ${n} resolvido passo a passo`);
    assert.ok(hasCue(st, "Exercício resolvido comentado") || hasCue(st, "Eu faço"), `${label}/${st.id}: exercício ${n} com o aluno prevendo os passos`);
  }
  assert.ok(!texts.some(({ e }) => new RegExp(`^Exercício resolvido ${o.resolved + 1}\\b`).test(e.content)), `${label}: exatamente ${o.resolved} exercícios resolvidos`);
  for (const st of c.steps.filter((s) => /^x\d+$/.test(s.id))) {
    assert.ok(hasCue(st, "Item gêmeo"), `${label}/${st.id}: item gêmeo para o aluno fazer sozinho`);
  }

  const ds = c.steps.filter((s) => /^d\d+$/.test(s.id));
  assert.equal(ds.length, o.challenges, `${label}: ${o.challenges} desafios`);
  for (const st of ds) {
    assert.ok(/^Desafio \d+/.test(st.title), `${label}/${st.id}: título "Desafio N"`);
    const shown = leaves(st);
    assert.ok(shown.some((e) => e.type === "diagram"), `${label}/${st.id}: desafio com figura`);
    for (const e of shown) {
      assert.ok(!["derivation", "table", "result", "list", "equation"].includes(e.type), `${label}/${st.id}: a resolução não aparece no quadro (${e.id})`);
    }
    assert.ok(hasCue(st, "Escada de dicas"), `${label}/${st.id}: escada de dicas`);
    assert.ok(hasCue(st, "Resolução (só no roteiro"), `${label}/${st.id}: resolução completa só no roteiro`);
    assert.equal(st.scratchpads.length, 0, `${label}/${st.id}: sem rascunho que mostre a resolução`);
  }
}
