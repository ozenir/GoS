/**
 * Aulas modelo do sistema: todas precisam passar na mesma validação
 * semântica aplicada às aulas geradas (ids, roteiro, LaTeX, rascunhos).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LESSON_ICONS, LessonContent, allPads, areasOf, validateLesson } from "@qi/shared";
import { checkLatex } from "../src/pedagogy/latex.ts";

// seed.ts importa o armazenamento: usa uma pasta temporária, nunca as aulas reais.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "qi-samples-"));
const { SAMPLES } = await import("../src/samples/seed.ts");

for (const s of SAMPLES) {
  test(`aula modelo válida: ${s.id}`, () => {
    const content = LessonContent.parse(s.content);
    assert.deepEqual(validateLesson(content, checkLatex), []);
    for (const step of content.steps) {
      assert.ok(!step.title.includes("$"), `título com LaTeX em ${step.id}`);
      for (const { pad } of allPads(step)) {
        assert.ok(pad.script.length > 0, `rascunho ${pad.id} sem fala`);
        assert.ok(pad.anchor, `rascunho ${pad.id} sem âncora`);
      }
    }
  });
}

test("Física por fundamento: cada fundamento com aula pronta tem a aula e a aula de exercícios, na ordem do currículo", () => {
  const f = SAMPLES.filter((s) => s.id.startsWith("fisica-"));
  const units = areasOf("Física").flatMap((a) => a.units.map((u) => u.slug));
  assert.ok(f.length >= 28 && f.length % 2 === 0, `${f.length} aulas de Física`);
  for (const s of f) {
    assert.ok(s.unit && units.includes(s.unit), `${s.id}: fundamento desconhecido`);
    assert.equal(s.grade, "", `${s.id}: Física não é organizada por série`);
    const plan = LessonContent.parse(s.content).plan;
    assert.equal(plan.subject, "Física");
    assert.ok(!/\d º ano|1º ano/.test(plan.level), `${s.id}: nível com série`);
  }
  // a ordem da biblioteca é a do currículo; cada aula é seguida da sua aula de exercícios
  for (let i = 0; i < f.length; i += 2) {
    assert.equal(f[i].role, "lesson", f[i].id);
    assert.equal(f[i + 1].role, "exercises", f[i + 1].id);
    assert.equal(f[i + 1].unit, f[i].unit);
    assert.equal(f[i].id, `fisica-${f[i].unit}`);
    assert.equal(f[i + 1].id, `fisica-${f[i].unit}-questoes`);
  }
  const order = f.filter((s) => s.role === "lesson").map((s) => units.indexOf(s.unit!));
  assert.deepEqual(order, [...order].sort((x, y) => x - y));
  // fundamentos com mais de uma aula pronta viram uma aula só
  const newton = LessonContent.parse(SAMPLES.find((s) => s.id === "fisica-leis-de-newton")!.content);
  assert.ok(newton.steps.some((st) => st.id.startsWith("b-")) && newton.steps.some((st) => st.id.startsWith("c-")), "Leis de Newton junta 3 aulas");
});

test("listas juntadas: questões renumeradas em sequência, um bloco por lista original", () => {
  const c = LessonContent.parse(SAMPLES.find((s) => s.id === "fisica-leis-de-newton-questoes")!.content);
  const nums = c.steps.filter((st) => /^q\d+a$/.test(st.id)).map((st) => Number(st.id.slice(1, -1)));
  assert.deepEqual(nums, Array.from({ length: 18 }, (_, i) => i + 1));
  for (const n of nums) {
    const st = c.steps.find((x) => x.id === `q${n}a`)!;
    assert.ok(st.title.startsWith(`Questão ${n}:`), st.title);
    assert.ok((st.board[0] as { content: string }).content.startsWith(`Questão ${n} ·`));
  }
  assert.equal(c.steps.filter((st) => /intro$/.test(st.id)).length, 3);
  assert.ok(c.plan.finalAnswer.includes("18-"), "gabarito com a numeração da lista inteira");
  for (const m of c.plan.commonMistakes) assert.ok(c.steps.some((st) => st.id === m.stepId), m.stepId);
});

test("cada aula modelo tem capa: ícone do tema; listas de questões com o caderno", () => {
  for (const s of SAMPLES) {
    assert.ok(s.icon && (LESSON_ICONS as readonly string[]).includes(s.icon), `${s.id} sem ícone válido`);
    if (s.id.endsWith("-questoes")) assert.equal(s.icon, "questoes", s.id);
  }
  const temas = SAMPLES.filter((s) => s.id.startsWith("fisica-") && !s.id.endsWith("-questoes")).map((s) => s.icon);
  assert.equal(new Set(temas).size, temas.length, "cada aula de Física com um ícone diferente");
});

test("biblioteca lista as aulas do sistema na ordem de SAMPLES", async () => {
  const { seedSamples } = await import("../src/samples/seed.ts");
  const { lessons } = await import("../src/store.ts");
  seedSamples();
  const listed = lessons.list().filter((l) => l.sample).map((l) => l.id);
  assert.deepEqual(listed, SAMPLES.map((s) => s.id));
});

test("listas de questões: blocos de 6 questões (1 aquecimento, 3 ENEM, 2 ITA), cada uma com enunciado, resolução e macete", () => {
  for (const s of SAMPLES.filter((x) => x.id.endsWith("-questoes"))) {
    const content = LessonContent.parse(s.content);
    const resolucoes = content.steps.filter((st) => /^q\d+b$/.test(st.id));
    const blocos = resolucoes.length / 6;
    assert.ok(Number.isInteger(blocos) && blocos >= 1, s.id);
    for (const st of resolucoes) assert.ok(st.board.some((el) => el.type === "note" && el.tone === "tip"), `${s.id} ${st.id} sem macete`);
    const fontes = content.steps.filter((st) => /^q\d+a$/.test(st.id)).map((st) => (st.board[0] as { content: string }).content);
    assert.equal(fontes.filter((t) => t.includes("Aquecimento")).length, blocos, s.id);
    assert.equal(fontes.filter((t) => t.includes("Nível ENEM") && t.includes("ENEM")).length, 3 * blocos, s.id);
    assert.equal(fontes.filter((t) => t.includes("Nível ITA") && t.includes("ITA")).length, 2 * blocos, s.id);
  }
});

test("simulador em cada aula modelo de Física, Matemática, Química e Biologia ", () => {
  const SIM_SUBJECTS = ["Física", "Matemática", "Química", "Biologia"];
  for (const s of SAMPLES) {
    const content = LessonContent.parse(s.content);
    if (SIM_SUBJECTS.includes(content.plan.subject)) assert.ok(content.simulator, `${s.id} sem simulador`);
    else assert.equal(content.simulator, null, `${s.id} não deveria ter simulador`);
    if (content.simulator) assert.ok(content.simulator.experiments.length >= 3, `${s.id}: poucos experimentos`);
  }
});

test("aulas modelo antigas (por série) saem da biblioteca e as anotações do professor vão para a aula do fundamento", async () => {
  const { seedSamples } = await import("../src/samples/seed.ts");
  const { lessons } = await import("../src/store.ts");
  const old = (id: string) => lessons.create({ id, subject: "Física", level: "Ensino Médio — 1º ano", depth: "basic", teacherNotes: "", hasImage: false, sample: true, quality: "balanced" });
  old("fisica-em1-polias");
  lessons.setAnnotation("fisica-em1-polias", "s4", "lembrar do fio inextensível");
  lessons.setAnnotation("fisica-em1-polias", "_geral", "turma B: pular a talha");
  old("fisica-em1-polias-questoes");
  lessons.setAnnotation("fisica-em1-polias-questoes", "q2b", "resolver no quadro com a turma");
  seedSamples();
  assert.equal(lessons.get("fisica-em1-polias"), null);
  assert.equal(lessons.get("fisica-em1-polias-questoes"), null);
  // polias é a 2ª parte de Leis de Newton: etapa s4 → b-s4; questão 2 da lista de polias → questão 8
  const aula = lessons.get("fisica-leis-de-newton")!;
  assert.equal(aula.annotations["b-s4"], "lembrar do fio inextensível");
  assert.ok(aula.annotations["_geral"].includes("turma B"));
  assert.ok(aula.content!.steps.some((st) => st.id === "b-s4"));
  assert.equal(lessons.get("fisica-leis-de-newton-questoes")!.annotations["q8b"], "resolver no quadro com a turma");
  assert.equal(aula.unit, "leis-de-newton");
  assert.equal(aula.role, "lesson");
});

test("pêndulo: aula de pré-requisitos ligada à aula e com todos os passos da metodologia", async () => {
  const { seedSamples } = await import("../src/samples/seed.ts");
  const { lessons } = await import("../src/store.ts");
  seedSamples();
  const aula = lessons.get("exemplo-pendulo-simples")!;
  const pre = lessons.get("exemplo-pendulo-simples-prerequisitos")!;
  assert.equal(aula.prerequisiteLesson, pre.id, "botão Pré-requisitos na aula do pêndulo");
  assert.equal(pre.prerequisiteFor, aula.id, "botão Ir para a aula na aula de pré-requisitos");
  assert.equal(aula.prerequisiteFor, "");
  const c = pre.content!;
  // aquecimento, diagnóstico, gabarito, desafio, 6 tijolos, mistura, explicar, ticket de saída
  assert.deepEqual(c.steps.map((s) => s.id), ["p1", "p2", "p3", "p4", "p5", "t1", "t2", "t3", "t4", "t5", "t6", "p12", "p13", "p14"]);
  const notes = (st: (typeof c.steps)[number]) => st.board.filter((el) => el.type === "note") as { title: string }[];
  for (const id of ["t1", "t2", "t3", "t4", "t5", "t6"]) {
    const st = c.steps.find((s) => s.id === id)!;
    assert.ok(notes(st).some((n) => n.title === "Para pensar"), `${id}: pergunta de por quê`);
    assert.ok(st.script.some((g) => g.cue?.startsWith("Autoexplicação")), `${id}: o aluno explica com as próprias palavras`);
    assert.ok(st.board.some((el) => el.id === `${id}-fade` && el.type === "table" && el.rows.length === 3), `${id}: exemplo com apoio retirado`);
    assert.ok(st.scratchpads.length > 0, `${id}: a regra é derivada num rascunho`);
    assert.ok(c.plan.commonMistakes.some((m) => m.stepId === id), `${id}: erro frequente`);
  }
  // no quadro, só o que se mostra ao aluno; a orientação pedagógica vem no roteiro, em ordem, junto das falas
  for (const st of c.steps) {
    assert.equal(st.teacherNotes, "", `${st.id}: notas viraram orientações na ordem das falas`);
    assert.ok(st.script.some((g) => g.cue), `${st.id}: tem orientação pedagógica no roteiro`);
    assert.ok(!notes(st).some((n) => /Explique|Regra|E agora|Guarde|tipo de erro/.test(n.title)), `${st.id}: sem instruções ao professor no quadro`);
  }
  // o diagnóstico tem uma pergunta por tijolo, e o ticket de saída cobre os seis
  const diag = c.steps.find((s) => s.id === "p3")!.board.find((el) => el.id === "p3-q") as { items: string[] };
  assert.equal(diag.items.length, 6);
  assert.ok(c.simulator && c.simulator.experiments.length >= 4, "o desafio é testado no simulador");
});
