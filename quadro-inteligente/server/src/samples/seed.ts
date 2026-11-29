import { LessonContent, validateLesson, type Depth, type Grade, type LessonContentInput, type LessonIcon } from "@qi/shared";
import { config } from "../config.ts";
import { lessons } from "../store.ts";
import { checkLatex } from "../pedagogy/latex.ts";
import { COMBUSTION_LESSON } from "./combustion.ts";
import { PENDULUM_LESSON } from "./pendulum.ts";
import { FISICA_EM1 } from "./fisica-em1/index.ts";
import { SAMPLE_SIMULATORS } from "./simulators.ts";
import { BIOLOGY_LESSON, ENGLISH_LESSON, GEOGRAPHY_LESSON, HISTORY_LESSON, MATH_LESSON, PORTUGUESE_LESSON } from "./disciplines.ts";

/** Aulas modelo, uma por disciplina (ordem de exibição). */
type Sample = { id: string; grade: Grade; depth?: Depth; icon?: LessonIcon; content: LessonContentInput };
const BASE: Sample[] = [
  { id: "modelo-matematica-funcao-quadratica", grade: "em1", icon: "parabola", content: MATH_LESSON },
  { id: "exemplo-pendulo-simples", grade: "em2", icon: "pendulo", content: PENDULUM_LESSON },
  { id: "exemplo-combustao-metano", grade: "em1", icon: "chama", content: COMBUSTION_LESSON },
  { id: "modelo-biologia-fotossintese", grade: "fund2", icon: "folha", content: BIOLOGY_LESSON },
  { id: "modelo-geografia-escala", grade: "fund2", icon: "mapa", content: GEOGRAPHY_LESSON },
  { id: "modelo-historia-revolucao-industrial", grade: "fund2", icon: "engrenagem", content: HISTORY_LESSON },
  { id: "modelo-portugues-crase", grade: "fund2", icon: "crase", content: PORTUGUESE_LESSON },
  { id: "modelo-ingles-present-perfect", grade: "fund2", icon: "balao", content: ENGLISH_LESSON },
  // Física · 1º ano do Ensino Médio (aulas completas do sistema)
  ...FISICA_EM1.map((l) => ({ ...l, grade: "em1" as const, depth: "basic" as const })),
];

/** Cada aula modelo recebe o seu simulador (null nas disciplinas sem simulação). */
export const SAMPLES: Sample[] = BASE.map((s) => ({ ...s, content: { ...s.content, simulator: SAMPLE_SIMULATORS[s.id] ?? s.content.simulator ?? null } }));

/** Registra (ou atualiza) as aulas de exemplo, preservando as anotações do professor. */
export function seedSamples() {
  lessons.setSampleOrder(SAMPLES.map((s) => s.id));
  for (const s of SAMPLES) {
    const content = LessonContent.parse(s.content);
    const problems = validateLesson(content, checkLatex);
    if (problems.length) console.warn(`[samples] ${s.id}:`, problems);
    if (!lessons.get(s.id)) {
      lessons.create({ id: s.id, subject: content.plan.subject, level: content.plan.level, grade: s.grade, depth: s.depth ?? "intermediate", teacherNotes: "", hasImage: false, sample: true, quality: config.ai.defaultQuality });
    }
    lessons.update(s.id, { status: "ready", content, title: content.plan.title, topic: content.plan.topic, subject: content.plan.subject, level: content.plan.level, grade: s.grade, icon: s.icon ?? "" });
  }
}
