import { LessonContent, validateLesson, type Depth, type Grade, type LessonContentInput, type LessonIcon, type LessonRole } from "@qi/shared";
import { config } from "../config.ts";
import { lessons } from "../store.ts";
import { checkLatex } from "../pedagogy/latex.ts";
import { COMBUSTION_LESSON } from "./combustion.ts";
import { PENDULUM_LESSON } from "./pendulum.ts";
import { PENDULUM_PREREQ_LESSON } from "./pendulum-prerequisites.ts";
import { MATH_CIRCLE_LESSON } from "./matematica-circulo.ts";
import { FISICA } from "./fisica/index.ts";
import { SAMPLE_SIMULATORS } from "./simulators.ts";
import { BIOLOGY_LESSON, ENGLISH_LESSON, GEOGRAPHY_LESSON, HISTORY_LESSON, MATH_LESSON, PORTUGUESE_LESSON } from "./disciplines.ts";

/** Aulas modelo, uma por disciplina (ordem de exibição). */
type Sample = {
  id: string; grade: Grade; depth?: Depth; icon?: LessonIcon; content: LessonContentInput;
  /** Fundamento e papel nele (Física); "" nas disciplinas sem fundamentos. */
  unit?: string; role?: LessonRole;
  /** Aula de pré-requisitos: id da aula que ela prepara (as duas ficam ligadas por botões na apresentação). */
  prerequisiteFor?: string;
  /** Aulas modelo antigas que viraram esta (anotações do professor são trazidas). */
  legacy?: { id: string; step: (stepId: string) => string }[];
};
const BASE: Sample[] = [
  { id: "modelo-matematica-funcao-quadratica", grade: "em1", icon: "parabola", content: MATH_LESSON },
  { id: "modelo-matematica-circulo-arco-setor", grade: "fund2", icon: "setor", content: MATH_CIRCLE_LESSON },
  { id: "exemplo-pendulo-simples", grade: "em2", icon: "pendulo", content: PENDULUM_LESSON },
  { id: "exemplo-pendulo-simples-prerequisitos", grade: "em2", icon: "tijolos", content: PENDULUM_PREREQ_LESSON, prerequisiteFor: "exemplo-pendulo-simples" },
  { id: "exemplo-combustao-metano", grade: "em1", icon: "chama", content: COMBUSTION_LESSON },
  { id: "modelo-biologia-fotossintese", grade: "fund2", icon: "folha", content: BIOLOGY_LESSON },
  { id: "modelo-geografia-escala", grade: "fund2", icon: "mapa", content: GEOGRAPHY_LESSON },
  { id: "modelo-historia-revolucao-industrial", grade: "fund2", icon: "engrenagem", content: HISTORY_LESSON },
  { id: "modelo-portugues-crase", grade: "fund2", icon: "crase", content: PORTUGUESE_LESSON },
  { id: "modelo-ingles-present-perfect", grade: "fund2", icon: "balao", content: ENGLISH_LESSON },
  // Física, por fundamento: aula + aula de exercícios de cada um (ordem do currículo)
  ...FISICA.map((l) => ({ ...l, grade: "" as const, depth: "basic" as const })),
];

/** Cada aula modelo recebe o seu simulador (null nas disciplinas sem simulação). */
export const SAMPLES: Sample[] = BASE.map((s) => ({ ...s, content: { ...s.content, simulator: SAMPLE_SIMULATORS[s.id] ?? s.content.simulator ?? null } }));

/**
 * Registra (ou atualiza) as aulas de exemplo, preservando as anotações do professor.
 * Aulas modelo que deixaram de existir (ex.: as antigas "fisica-em1-*", hoje juntadas
 * por fundamento) são removidas, e as anotações delas passam para a aula nova.
 */
export function seedSamples() {
  lessons.setSampleOrder(SAMPLES.map((s) => s.id));
  /** Aula → a sua aula de pré-requisitos. */
  const prereqOf = new Map(SAMPLES.filter((s) => s.prerequisiteFor).map((s) => [s.prerequisiteFor!, s.id]));
  for (const s of SAMPLES) {
    const content = LessonContent.parse(s.content);
    const problems = validateLesson(content, checkLatex);
    if (problems.length) console.warn(`[samples] ${s.id}:`, problems);
    if (!lessons.get(s.id)) {
      lessons.create({ id: s.id, subject: content.plan.subject, level: content.plan.level, grade: s.grade, depth: s.depth ?? "intermediate", teacherNotes: "", hasImage: false, sample: true, quality: config.ai.defaultQuality });
    }
    lessons.update(s.id, { status: "ready", content, title: content.plan.title, topic: content.plan.topic, subject: content.plan.subject, level: content.plan.level, grade: s.grade, unit: s.unit ?? "", role: s.role ?? "", icon: s.icon ?? "", prerequisiteLesson: prereqOf.get(s.id) ?? "", prerequisiteFor: s.prerequisiteFor ?? "" });
  }
  retireOldSamples();
}

function retireOldSamples() {
  const current = new Set(SAMPLES.map((s) => s.id));
  const successor = new Map<string, { id: string; step: (stepId: string) => string }>();
  for (const s of SAMPLES) for (const l of s.legacy ?? []) successor.set(l.id, { id: s.id, step: l.step });
  for (const old of lessons.list()) {
    if (!old.sample || current.has(old.id)) continue;
    const next = successor.get(old.id);
    const notes = lessons.get(old.id)?.annotations ?? {};
    if (next) {
      const have = lessons.get(next.id)?.annotations ?? {};
      for (const [key, text] of Object.entries(notes)) {
        const k = key === "_geral" ? key : next.step(key);
        if (!text.trim()) continue;
        // a nota geral de várias aulas antigas é somada; as de etapa só entram se a etapa ainda não tiver nota
        if (k === "_geral" && have[k]) { if (!have[k].includes(text)) lessons.setAnnotation(next.id, k, `${have[k]}\n\n${text}`); }
        else if (!have[k]) lessons.setAnnotation(next.id, k, text);
      }
    }
    lessons.remove(old.id);
  }
}
