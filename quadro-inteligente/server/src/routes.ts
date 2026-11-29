import fs from "node:fs";
import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { z } from "zod";
import { createHash } from "node:crypto";
import { ASSIST_ACTIONS, DEPTHS, DEPTH_LABELS, GRADES, LESSON_ROLES, UNIT_SLUGS, LessonContent, QUALITIES, type LessonRecord } from "@qi/shared";
import { AIError, getAI } from "./ai/index.ts";
import { config, PRESETS } from "./config.ts";
import { modelLabel } from "./ai/pricing.ts";
import { imagePath, lessons } from "./store.ts";
import { ImageError, normalizeImage } from "./images.ts";
import { analyze, assist, generate } from "./pedagogy/engine.ts";
import { openSse } from "./sse.ts";

export const api = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxBytes, files: 1, fields: 10, fieldSize: 20_000 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)),
});

function lessonOr404(req: Request, res: Response) {
  const lesson = lessons.get(String(req.params.id));
  if (!lesson) res.status(404).json({ error: "Aula não encontrada." });
  return lesson;
}

/** Evita que a mesma aula seja processada duas vezes em paralelo. */
const running = new Set<string>();

api.get("/health", (_req, res) => {
  const presets = Object.fromEntries(
    QUALITIES.map((q) => [q, { analysis: modelLabel(PRESETS[q].analysis), lesson: modelLabel(PRESETS[q].lesson) }]),
  );
  res.json({
    ok: true,
    storage: config.dataDir,
    ai: { provider: getAI().name, configured: getAI().isConfigured(), defaultQuality: config.ai.defaultQuality, presets, cache: config.ai.cache },
  });
});

/** Aulas já salvas com a mesma questão (para reabrir sem gastar créditos). */
function duplicatesOf(lesson: LessonRecord) {
  return lessons.findByImageHash(lesson.imageHash, lesson.id).map((l) => ({ id: l.id, title: l.title, status: l.status, updatedAt: l.updatedAt }));
}

api.get("/lessons", (_req, res) => {
  res.json(lessons.list());
});

const CreateBody = z.object({
  subject: z.string().max(80).default(""),
  level: z.string().max(120).default(""),
  grade: z.enum([...GRADES, ""]).default(""),
  /** Pasta de fundamento escolhida ao criar (Física): fundamento e papel nele. */
  unit: z.string().refine((v) => v === "" || UNIT_SLUGS.includes(v)).default(""),
  role: z.enum([...LESSON_ROLES, ""]).default(""),
  depth: z.enum(DEPTHS).default("intermediate"),
  quality: z.enum(QUALITIES).default(config.ai.defaultQuality),
  teacherNotes: z.string().max(2000).default(""),
  rotate: z.coerce.number().default(0),
});
const levelOf = (depth: keyof typeof DEPTH_LABELS, level: string) => level || DEPTH_LABELS[depth].level;

api.post("/lessons", upload.single("image"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Envie uma imagem JPG, JPEG, PNG ou WEBP." });
    return;
  }
  const body = CreateBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Dados do formulário inválidos." });
    return;
  }
  let image: Buffer;
  try {
    image = await normalizeImage(req.file.buffer, body.data.rotate);
  } catch (e) {
    res.status(400).json({ error: e instanceof ImageError ? e.message : "Não foi possível processar a imagem." });
    return;
  }
  const imageHash = createHash("sha256").update(image).digest("hex");
  const lesson = lessons.create({ ...body.data, level: levelOf(body.data.depth, body.data.level), hasImage: true, imageHash });
  fs.writeFileSync(imagePath(lesson.id), image);
  res.status(201).json({ lesson, duplicates: duplicatesOf(lesson) });
});

const TextBody = CreateBody.omit({ rotate: true }).extend({ text: z.string().trim().min(10).max(8000) });

/** Cria uma aula a partir de um enunciado digitado (ex.: o "problema irmão"). */
api.post("/lessons/text", (req, res) => {
  const body = TextBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Digite o enunciado da questão (mínimo de 10 caracteres)." });
    return;
  }
  const { text, ...rest } = body.data;
  const imageHash = `txt-${createHash("sha256").update(text.replace(/\s+/g, " ").toLowerCase()).digest("hex")}`;
  const lesson = lessons.create({ ...rest, level: levelOf(rest.depth, rest.level), hasImage: false, sourceText: text, imageHash });
  res.status(201).json({ lesson, duplicates: duplicatesOf(lesson) });
});

api.get("/lessons/:id", (req, res) => {
  const lesson = lessonOr404(req, res);
  if (lesson) res.json(lesson);
});

api.get("/lessons/:id/image", (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const p = imagePath(lesson.id);
  if (!fs.existsSync(p)) {
    res.status(404).end();
    return;
  }
  res.setHeader("Content-Type", "image/jpeg");
  res.setHeader("Cache-Control", "private, max-age=86400");
  fs.createReadStream(p).pipe(res);
});

const PatchBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  depth: z.enum(DEPTHS).optional(),
  quality: z.enum(QUALITIES).optional(),
  level: z.string().max(120).optional(),
  subject: z.string().trim().max(80).optional(),
  grade: z.enum([...GRADES, ""]).optional(),
  /** Fundamento (pasta) e papel nele: mover a aula para "Gravitação › Aula de exercícios", por exemplo. */
  unit: z.string().refine((v) => v === "" || UNIT_SLUGS.includes(v)).optional(),
  role: z.enum([...LESSON_ROLES, ""]).optional(),
  teacherNotes: z.string().max(2000).optional(),
  content: LessonContent.optional(),
});

api.patch("/lessons/:id", (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const body = PatchBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Dados inválidos." });
    return;
  }
  res.json(lessons.update(lesson.id, body.data));
});

const AnnotationBody = z.object({ key: z.string().min(1).max(100), text: z.string().max(20000) });

/** Anotações privadas do professor: gravadas somente no arquivo JSON da aula. */
api.put("/lessons/:id/annotations", (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const body = AnnotationBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Anotação inválida." });
    return;
  }
  const saved = lessons.setAnnotation(lesson.id, body.data.key, body.data.text);
  res.json({ annotations: saved.annotations, updatedAt: saved.updatedAt });
});

api.delete("/lessons/:id", (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  lessons.remove(lesson.id);
  res.status(204).end();
});

/** Executa uma operação longa de IA transmitindo o progresso por SSE. */
async function streamJob(req: Request, res: Response, id: string, job: (emit: ReturnType<typeof openSse>["send"], signal: AbortSignal) => Promise<unknown>) {
  if (running.has(id)) {
    res.status(409).json({ error: "Esta aula já está sendo processada. Aguarde." });
    return;
  }
  if (!getAI().isConfigured()) {
    res.status(503).json({ error: "O preparo de aulas não está configurado. Defina ANTHROPIC_API_KEY em server/.env e reinicie o sistema." });
    return;
  }
  running.add(id);
  const sse = openSse(res);
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableFinished) controller.abort();
  });
  try {
    await job(sse.send, controller.signal);
    sse.send({ type: "done", lesson: lessons.get(id)! });
  } catch (err) {
    const e = err instanceof AIError ? err : new AIError("Erro inesperado no servidor.", "unknown", true);
    if (e.code !== "aborted") console.error(`[job ${id}]`, e.code, e.message, e.details ?? "");
    sse.send({ type: "error", message: e.message, retryable: e.retryable });
  } finally {
    running.delete(id);
    sse.end();
  }
}

const AnalyzeBody = z.object({ corrections: z.string().max(6000).default(""), force: z.boolean().default(false) });
const GenerateBody = z.object({ force: z.boolean().default(false) });

api.post("/lessons/:id/analyze", async (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const body = AnalyzeBody.safeParse(req.body ?? {});
  const { corrections, force } = body.success ? body.data : { corrections: "", force: false };
  await streamJob(req, res, lesson.id, (emit, signal) => analyze(lesson.id, corrections, emit, signal, { force }));
});

api.post("/lessons/:id/generate", async (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const body = GenerateBody.safeParse(req.body ?? {});
  const force = body.success ? body.data.force : false;
  await streamJob(req, res, lesson.id, (emit, signal) => generate(lesson.id, emit, signal, { force }));
});

const AssistBody = z.object({ stepId: z.string().min(1).max(100), action: z.enum(ASSIST_ACTIONS) });

api.post("/lessons/:id/assist", async (req, res) => {
  const lesson = lessonOr404(req, res);
  if (!lesson) return;
  const body = AssistBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Ação inválida." });
    return;
  }
  await streamJob(req, res, lesson.id, (emit, signal) => assist(lesson.id, body.data.stepId, body.data.action, emit, signal));
});

api.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? `A imagem excede ${Math.round(config.upload.maxBytes / 1024 / 1024)} MB.` : "Falha no envio do arquivo.";
    res.status(400).json({ error: msg });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Erro interno do servidor." });
});
