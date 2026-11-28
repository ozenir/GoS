/**
 * Motor pedagógico: orquestra as fases da IA.
 *   FASE A — analyze():  leitura da questão, resolução e verificação.
 *   FASE B — generate(): transformação da resolução em aula (quadro + roteiro).
 *   assist():            etapas complementares sob demanda.
 *
 * - Modelo por fase conforme o perfil de custo da aula (PRESETS).
 * - Cache local: questões/configurações idênticas não gastam créditos.
 * - Validação de formato (Zod) e semântica (ids, referências, LaTeX,
 *   expressões); problemas geram uma rodada de correção, o resto é saneado.
 * - Consumo de tokens e custo estimado acumulados no arquivo da aula.
 */
import fs from "node:fs";
import {
  Analysis,
  LessonContent,
  SupplementContent,
  sanitizeLesson,
  sanitizeSteps,
  validateLesson,
  validateSteps,
  type AssistAction,
  type LessonRecord,
  type ProgressEvent,
  type Step,
} from "@qi/shared";
import { AIError, getAI, type ContentPart, type StructuredRequest } from "../ai/index.ts";
import { estimateCost, modelLabel } from "../ai/pricing.ts";
import { cacheGet, cacheSet, hashOf } from "../cache.ts";
import { config, PRESETS } from "../config.ts";
import { imagePath, lessons } from "../store.ts";
import { checkLatex } from "./latex.ts";
import {
  ANALYSIS_SYSTEM,
  ASSIST_SYSTEM,
  LESSON_SYSTEM,
  PROMPT_VERSION,
  analysisUserText,
  assistUserText,
  lessonUserText,
} from "./prompts.ts";

type Emit = (ev: ProgressEvent) => void;

function imagePart(id: string): ContentPart | null {
  const p = imagePath(id);
  if (!fs.existsSync(p)) return null;
  return { type: "image", mediaType: "image/jpeg", base64: fs.readFileSync(p).toString("base64") };
}

/** Repassa o resumo do raciocínio da IA em blocos (evita inundar o cliente). */
function thinkingForwarder(emit: Emit) {
  let buf = "";
  let timer: NodeJS.Timeout | null = null;
  const flush = () => {
    if (buf) emit({ type: "thinking", text: buf });
    buf = "";
    timer = null;
  };
  return {
    push(delta: string) {
      buf += delta;
      timer ??= setTimeout(flush, 250);
    },
    flush() {
      if (timer) clearTimeout(timer);
      flush();
    },
  };
}

function progressCounter(emit: Emit) {
  let last = 0;
  return (_d: string, snapshot: string) => {
    const now = Date.now();
    if (now - last < 600) return;
    last = now;
    const steps = (snapshot.match(/"goal"\s*:/g) ?? []).length;
    emit({ type: "progress", chars: snapshot.length, steps });
  };
}

/** Chama a IA, registra consumo e, se houver problemas semânticos, pede uma correção. */
async function generateValidated<T>(
  lessonId: string,
  req: StructuredRequest<T>,
  emit: Emit,
  semanticCheck: (data: T) => string[],
): Promise<{ data: T; problems: string[] }> {
  const record = (r: { usage: Parameters<typeof estimateCost>[1]; model: string }) =>
    lessons.addUsage(lessonId, {
      calls: 1,
      inputTokens: r.usage.inputTokens + r.usage.cacheReadTokens + r.usage.cacheWriteTokens,
      outputTokens: r.usage.outputTokens,
      costUsd: estimateCost(r.model, r.usage),
    });
  const first = await getAI().generateStructured(req);
  record(first);
  let data = first.data;
  let problems = semanticCheck(data);
  if (problems.length > 0) {
    emit({ type: "status", phase: "repair", message: `Revisando ${problems.length} detalhe(s) de formatação...` });
    console.warn(`[engine] ${problems.length} problema(s) semântico(s); pedindo correção.`, problems.slice(0, 10));
    try {
      const repaired = await getAI().generateStructured({
        ...req,
        content: [
          ...req.content,
          {
            type: "text",
            text: `Uma versão anterior da sua resposta tinha os problemas abaixo. Corrija TODOS mantendo o restante do conteúdo (mesma qualidade pedagógica, mesma ordem) e devolva o objeto completo.\n\n# Problemas\n${problems.map((p) => `- ${p}`).join("\n")}\n\n# Versão anterior\n${JSON.stringify(data)}`,
          },
        ],
        onText: undefined,
      });
      record(repaired);
      const repairedProblems = semanticCheck(repaired.data);
      if (repairedProblems.length <= problems.length) {
        data = repaired.data;
        problems = repairedProblems;
      }
    } catch (err) {
      console.warn("[engine] Correção falhou; mantendo a versão original.", (err as Error).message);
    }
  }
  return { data, problems };
}

function sourceKey(lesson: LessonRecord) {
  return lesson.imageHash || hashOf(lesson.sourceText.trim());
}

export interface JobOptions { force?: boolean }

export async function analyze(id: string, corrections: string, emit: Emit, signal?: AbortSignal, opts: JobOptions = {}): Promise<LessonRecord> {
  const lesson = lessons.get(id);
  if (!lesson) throw new AIError("Aula não encontrada.", "bad_request", false);
  const img = imagePart(id);
  if (!img && !lesson.sourceText.trim()) throw new AIError("A questão (imagem ou enunciado) não foi encontrada.", "bad_request", false);
  const model = PRESETS[lesson.quality].analysis;
  const key = hashOf(PROMPT_VERSION, "analysis", model, sourceKey(lesson), lesson.subject, lesson.depth, lesson.level, lesson.teacherNotes, corrections);

  const finish = (data: Analysis) =>
    lessons.update(id, {
      status: "analyzed",
      analysis: data,
      error: "",
      subject: lesson.subject || data.subject,
      topic: data.topic,
      title: lesson.title || data.topic,
      level: lesson.level || data.suggestedLevel,
    });

  const cached = opts.force ? null : cacheGet<Analysis>("analise", key);
  if (cached) {
    const parsed = Analysis.safeParse(cached);
    if (parsed.success) {
      lessons.addUsage(id, { cacheHits: 1 });
      emit({ type: "cache", message: "Análise carregada do cache local — nenhum crédito de API foi usado." });
      return finish(parsed.data);
    }
  }

  lessons.update(id, { status: "analyzing", error: "" });
  emit({ type: "status", phase: "reading", message: `Lendo a questão com ${modelLabel(model)}...` });
  const thinking = thinkingForwarder(emit);
  let phase: "reading" | "solving" | "writing" = "reading";
  try {
    const { data } = await generateValidated(
      id,
      {
        model,
        system: ANALYSIS_SYSTEM,
        content: [
          ...(img ? [img] : []),
          { type: "text", text: analysisUserText({ ...lesson, corrections }) },
        ],
        schema: Analysis,
        schemaName: "analysis",
        maxTokens: 32000,
        effort: config.ai.effortAnalysis,
        signal,
        onThinking: (d) => {
          if (phase === "reading") {
            phase = "solving";
            emit({ type: "status", phase: "solving", message: "Resolvendo e verificando a resolução..." });
          }
          thinking.push(d);
        },
        onText: () => {
          if (phase !== "writing") {
            phase = "writing";
            thinking.flush();
            emit({ type: "status", phase: "writing", message: "Organizando a estrutura pedagógica da aula..." });
          }
        },
      },
      emit,
      (a) => {
        const problems: string[] = [];
        a.formulas.forEach((f) => { const e = checkLatex(f.latex, true); if (e) problems.push(`Fórmula "${f.name}": LaTeX inválido (${e}).`); });
        a.solution.forEach((s, i) => s.latex.forEach((l) => { const e = checkLatex(l, true); if (e) problems.push(`Resolução, passo ${i + 1}: LaTeX inválido "${l}" (${e}).`); }));
        if (a.finalAnswer.latex) { const e = checkLatex(a.finalAnswer.latex, true); if (e) problems.push(`Resposta final: LaTeX inválido (${e}).`); }
        return problems;
      },
    );
    thinking.flush();
    cacheSet("analise", key, data);
    const blocking = data.uncertainties.filter((u) => u.blocking).length;
    if (blocking) emit({ type: "warning", message: `A IA precisa de confirmação em ${blocking} ponto(s) antes de gerar a aula.` });
    return finish(data);
  } catch (err) {
    thinking.flush();
    const e = err instanceof AIError ? err : new AIError("Falha inesperada na análise.", "unknown", true, String(err));
    lessons.update(id, { status: lesson.analysis ? "analyzed" : "error", error: e.message });
    throw e;
  }
}

export async function generate(id: string, emit: Emit, signal?: AbortSignal, opts: JobOptions = {}): Promise<LessonRecord> {
  const lesson = lessons.get(id);
  if (!lesson?.analysis) throw new AIError("Analise a questão antes de gerar a aula.", "bad_request", false);
  // Economia de tokens: a foto só é reenviada quando há figura a redesenhar.
  const img = lesson.analysis.transcription.figureDescription.trim() ? imagePart(id) : null;
  const model = PRESETS[lesson.quality].lesson;
  const key = hashOf(PROMPT_VERSION, "lesson", model, lesson.analysis, lesson.level, lesson.depth, lesson.teacherNotes, Boolean(img));

  const finish = (data: LessonContent) => {
    const content = sanitizeLesson({
      ...data,
      plan: { ...data.plan, statement: data.plan.statement || lesson.analysis!.transcription.statement },
    });
    return lessons.update(id, {
      status: "ready",
      content,
      error: "",
      title: lesson.title && lesson.title !== lesson.analysis!.topic ? lesson.title : content.plan.title,
      topic: content.plan.topic,
      subject: content.plan.subject || lesson.subject,
    });
  };

  const cached = opts.force ? null : cacheGet<LessonContent>("aula", key);
  if (cached) {
    const parsed = LessonContent.safeParse(cached);
    if (parsed.success) {
      lessons.addUsage(id, { cacheHits: 1 });
      emit({ type: "cache", message: "Aula carregada do cache local — nenhum crédito de API foi usado." });
      return finish(parsed.data);
    }
  }

  lessons.update(id, { status: "generating", error: "" });
  emit({ type: "status", phase: "planning", message: `Planejando os blocos da aula com ${modelLabel(model)}...` });
  const thinking = thinkingForwarder(emit);
  const counter = progressCounter(emit);
  let writing = false;
  try {
    const { data, problems } = await generateValidated(
      id,
      {
        model,
        system: LESSON_SYSTEM,
        content: [
          ...(img ? [img] : []),
          { type: "text", text: lessonUserText({ analysis: lesson.analysis, level: lesson.level, depth: lesson.depth, teacherNotes: lesson.teacherNotes, hasImage: Boolean(img) }) },
        ],
        schema: LessonContent,
        schemaName: "lesson",
        maxTokens: 64000,
        effort: config.ai.effortLesson,
        signal,
        onThinking: (d) => thinking.push(d),
        onText: (d, snap) => {
          if (!writing) {
            writing = true;
            thinking.flush();
            emit({ type: "status", phase: "writing", message: "Escrevendo o quadro e o roteiro do professor..." });
          }
          counter(d, snap);
        },
      },
      emit,
      (c) => validateLesson(c, checkLatex),
    );
    if (problems.length) {
      console.warn("[engine] Problemas remanescentes saneados:", problems.slice(0, 10));
      emit({ type: "warning", message: "Alguns detalhes visuais foram ajustados automaticamente." });
    }
    cacheSet("aula", key, data);
    return finish(data);
  } catch (err) {
    thinking.flush();
    const e = err instanceof AIError ? err : new AIError("Falha inesperada ao gerar a aula.", "unknown", true, String(err));
    lessons.update(id, { status: lesson.content ? "ready" : "analyzed", error: e.message });
    throw e;
  }
}

export async function assist(id: string, stepId: string, action: AssistAction, emit: Emit, signal?: AbortSignal): Promise<LessonRecord> {
  const lesson = lessons.get(id);
  if (!lesson?.content) throw new AIError("A aula ainda não foi gerada.", "bad_request", false);
  const index = lesson.content.steps.findIndex((s) => s.id === stepId);
  if (index < 0) throw new AIError("Etapa não encontrada.", "bad_request", false);
  const current = lesson.content.steps[index];
  const idPrefix = `x${Date.now().toString(36)}-`;
  const model = PRESETS[lesson.quality].assist;
  const thinking = thinkingForwarder(emit);
  emit({ type: "status", phase: "planning", message: `Preparando a etapa complementar com ${modelLabel(model)}...` });
  try {
    const img = imagePart(id);
    const { data } = await generateValidated(
      id,
      {
        model,
        system: ASSIST_SYSTEM,
        content: [
          ...(img && (action === "alternative_solution" || action === "formula_origin") ? [img] : []),
          { type: "text", text: assistUserText({ action, content: lesson.content, current, analysis: lesson.analysis, depth: lesson.depth, idPrefix }) },
        ],
        schema: SupplementContent,
        schemaName: "supplement",
        maxTokens: 32000,
        effort: config.ai.effortAssist,
        signal,
        onThinking: (d) => thinking.push(d),
        onText: () => thinking.flush(),
      },
      emit,
      (s) => {
        // Valida a etapa nova no contexto da aula (ids não podem colidir com os existentes).
        const all = [...lesson.content!.steps, s.step];
        const n = all.length;
        return validateSteps(all, checkLatex).filter((p) => p.startsWith(`etapa ${n} `) || p.startsWith(`etapa ${n}:`) || p.includes("duplicado"));
      },
    );
    thinking.flush();
    let step: Step = { ...data.step, kind: "supplement" };
    const taken = new Set(lesson.content.steps.map((s) => s.id));
    if (taken.has(step.id)) step = { ...step, id: `${idPrefix}step` };
    const steps = [...lesson.content.steps];
    steps.splice(index + 1, 0, step);
    const fresh = lessons.get(id)!;
    return lessons.update(id, { content: { ...fresh.content!, steps: sanitizeSteps(steps) } });
  } catch (err) {
    thinking.flush();
    throw err instanceof AIError ? err : new AIError("Falha ao gerar a etapa complementar.", "unknown", true, String(err));
  }
}
