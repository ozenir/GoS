/**
 * Aulas modelo do sistema: todas precisam passar na mesma validação
 * semântica aplicada às aulas geradas (ids, roteiro, LaTeX, rascunhos).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LESSON_ICONS, LessonContent, allPads, validateLesson } from "@qi/shared";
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

test("Física · 1º ano EM: 20 aulas em ordem de currículo, cada uma seguida da sua lista de questões", () => {
  const f = SAMPLES.filter((s) => s.id.startsWith("fisica-em1-"));
  assert.equal(f.length, 40);
  for (const s of f) {
    assert.equal(s.grade, "em1");
    assert.equal(LessonContent.parse(s.content).plan.subject, "Física");
  }
  // A ordem da biblioteca é a ordem de SAMPLES: cada lista vem logo depois da sua aula.
  const ids = f.map((s) => s.id);
  for (let i = 0; i < ids.length; i += 2) assert.equal(ids[i + 1], `${ids[i]}-questoes`);
  const pos = (id: string) => ids.indexOf(`fisica-em1-${id}`);
  for (const [antes, depois] of [["04-queda-livre", "vetores"], ["vetores", "05-lancamento-obliquo"], ["08-atrito-plano-inclinado", "polias"], ["10-conservacao-energia", "forca-elastica"], ["12-gravitacao-kepler", "equilibrio-ponto"], ["hidrostatica", "empuxo"]]) {
    assert.ok(pos(antes) >= 0 && pos(antes) < pos(depois), `${antes} antes de ${depois}`);
  }
});

test("cada aula modelo tem capa: ícone do tema; listas de questões com o caderno", () => {
  for (const s of SAMPLES) {
    assert.ok(s.icon && (LESSON_ICONS as readonly string[]).includes(s.icon), `${s.id} sem ícone válido`);
    if (s.id.endsWith("-questoes")) assert.equal(s.icon, "questoes", s.id);
  }
  const temas = SAMPLES.filter((s) => s.id.startsWith("fisica-em1-") && !s.id.endsWith("-questoes")).map((s) => s.icon);
  assert.equal(new Set(temas).size, temas.length, "cada aula de Física com um ícone diferente");
});

test("biblioteca lista as aulas do sistema na ordem de SAMPLES", async () => {
  const { seedSamples } = await import("../src/samples/seed.ts");
  const { lessons } = await import("../src/store.ts");
  seedSamples();
  const listed = lessons.list().filter((l) => l.sample).map((l) => l.id);
  assert.deepEqual(listed, SAMPLES.map((s) => s.id));
});

test("listas de questões: 6 questões (1 aquecimento, 3 ENEM, 2 ITA), cada uma com enunciado, resolução e macete", () => {
  for (const s of SAMPLES.filter((x) => x.id.endsWith("-questoes"))) {
    const content = LessonContent.parse(s.content);
    const resolucoes = content.steps.filter((st) => /^q\d+b$/.test(st.id));
    assert.equal(resolucoes.length, 6, s.id);
    for (const st of resolucoes) assert.ok(st.board.some((el) => el.type === "note" && el.tone === "tip"), `${s.id} ${st.id} sem macete`);
    const fontes = content.steps.filter((st) => /^q\d+a$/.test(st.id)).map((st) => (st.board[0] as { content: string }).content);
    assert.equal(fontes.filter((t) => t.includes("Aquecimento")).length, 1, s.id);
    assert.equal(fontes.filter((t) => t.includes("Nível ENEM") && t.includes("ENEM")).length, 3, s.id);
    assert.equal(fontes.filter((t) => t.includes("Nível ITA") && t.includes("ITA")).length, 2, s.id);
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
