/**
 * Aulas modelo do sistema: todas precisam passar na mesma validação
 * semântica aplicada às aulas geradas (ids, roteiro, LaTeX, rascunhos).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LessonContent, allPads, validateLesson } from "@qi/shared";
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

test("Física · 1º ano EM: 12 aulas, cada uma seguida da sua lista de questões, na pasta correta", () => {
  const f = SAMPLES.filter((s) => s.id.startsWith("fisica-em1-"));
  assert.equal(f.length, 24);
  for (const s of f) {
    assert.equal(s.grade, "em1");
    assert.equal(LessonContent.parse(s.content).plan.subject, "Física");
  }
  // A biblioteca ordena as aulas do sistema pelo id: cada lista vem logo depois da sua aula.
  const ids = f.map((s) => s.id).sort((a, b) => a.localeCompare(b));
  for (let i = 0; i < ids.length; i += 2) assert.equal(ids[i + 1], `${ids[i]}-questoes`);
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
