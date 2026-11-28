import { LessonContent, validateLesson } from "@qi/shared";
import { config } from "../config.ts";
import { lessons } from "../store.ts";
import { checkLatex } from "../pedagogy/latex.ts";
import { COMBUSTION_LESSON } from "./combustion.ts";
import { PENDULUM_LESSON } from "./pendulum.ts";
import { BIOLOGY_LESSON, ENGLISH_LESSON, GEOGRAPHY_LESSON, HISTORY_LESSON, MATH_LESSON, PORTUGUESE_LESSON } from "./disciplines.ts";

/** Aulas modelo, uma por disciplina (ordem de exibição). */
export const SAMPLES = [
  { id: "modelo-matematica-funcao-quadratica", content: MATH_LESSON },
  { id: "exemplo-pendulo-simples", content: PENDULUM_LESSON },
  { id: "exemplo-combustao-metano", content: COMBUSTION_LESSON },
  { id: "modelo-biologia-fotossintese", content: BIOLOGY_LESSON },
  { id: "modelo-geografia-escala", content: GEOGRAPHY_LESSON },
  { id: "modelo-historia-revolucao-industrial", content: HISTORY_LESSON },
  { id: "modelo-portugues-crase", content: PORTUGUESE_LESSON },
  { id: "modelo-ingles-present-perfect", content: ENGLISH_LESSON },
];

/** Registra (ou atualiza) as aulas de exemplo, preservando as anotações do professor. */
export function seedSamples() {
  for (const s of SAMPLES) {
    const content = LessonContent.parse(s.content);
    const problems = validateLesson(content, checkLatex);
    if (problems.length) console.warn(`[samples] ${s.id}:`, problems);
    if (!lessons.get(s.id)) {
      lessons.create({ id: s.id, subject: content.plan.subject, level: content.plan.level, depth: "intermediate", teacherNotes: "", hasImage: false, sample: true, quality: config.ai.defaultQuality });
    }
    lessons.update(s.id, { status: "ready", content, title: content.plan.title, topic: content.plan.topic, subject: content.plan.subject, level: content.plan.level });
  }
}
