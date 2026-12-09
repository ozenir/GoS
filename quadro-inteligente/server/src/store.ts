/**
 * Armazenamento local das aulas: um arquivo .json por aula em
 * server/aulas-salvas/ (pasta fora do Git). Cada arquivo contém tudo da aula:
 * análise, conteúdo, anotações privadas do professor e consumo da API.
 * As imagens ficam em aulas-salvas/imagens/. Gravações são atômicas.
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import {
  Analysis,
  inferGrade,
  isGrade,
  isLessonRole,
  type Grade,
  type LessonRole,
  LessonContent,
  type Depth,
  type LessonRecord,
  type LessonSummary,
  type Quality,
  type UsageInfo,
} from "@qi/shared";
import { config } from "./config.ts";

const DIR = config.dataDir;
const IMAGES = path.join(DIR, "imagens");
fs.mkdirSync(IMAGES, { recursive: true });

const EMPTY_USAGE: UsageInfo = { calls: 0, cacheHits: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
const ID_RE = /^[A-Za-z0-9-]{8,64}$/;

const fileOf = (id: string) => path.join(DIR, `${id}.json`);
export const imagePath = (id: string) => path.join(IMAGES, `${id}.jpg`);

function writeAtomic(file: string, data: string) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, data, "utf8");
  fs.renameSync(tmp, file);
}

/** Completa campos de versões anteriores e preenche padrões do esquema. */
function normalize(raw: Partial<LessonRecord> & { id: string }): LessonRecord {
  const content = raw.content ? LessonContent.safeParse(raw.content) : null;
  const analysis = raw.analysis ? Analysis.safeParse(raw.analysis) : null;
  return {
    id: raw.id,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    status: raw.status ?? "uploaded",
    title: raw.title ?? "",
    subject: raw.subject ?? "",
    topic: raw.topic ?? "",
    level: raw.level ?? "",
    grade: raw.grade !== undefined && isGrade(raw.grade) ? raw.grade : inferGrade(raw.level ?? ""),
    unit: typeof raw.unit === "string" ? raw.unit : "",
    role: isLessonRole(raw.role) ? raw.role : "",
    prerequisiteLesson: typeof raw.prerequisiteLesson === "string" ? raw.prerequisiteLesson : "",
    prerequisiteFor: typeof raw.prerequisiteFor === "string" ? raw.prerequisiteFor : "",
    depth: raw.depth ?? "intermediate",
    teacherNotes: raw.teacherNotes ?? "",
    hasImage: raw.hasImage ?? false,
    analysis: analysis?.success ? analysis.data : (raw.analysis ?? null),
    content: content?.success ? content.data : (raw.content ?? null),
    error: raw.error ?? "",
    sample: raw.sample ?? false,
    icon: raw.icon ?? "",
    quality: raw.quality ?? config.ai.defaultQuality,
    sourceText: raw.sourceText ?? "",
    imageHash: raw.imageHash ?? "",
    annotations: raw.annotations ?? {},
    usage: { ...EMPTY_USAGE, ...(raw.usage ?? {}) },
  };
}

const index = new Map<string, LessonRecord>();
/** Ordem de exibição das aulas do sistema (a ordem do currículo); as demais vêm por id. */
let sampleOrder = new Map<string, number>();
const sampleRank = (id: string) => sampleOrder.get(id) ?? Number.MAX_SAFE_INTEGER;

function load() {
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith(".json")) continue;
    const id = f.slice(0, -5);
    if (!ID_RE.test(id)) continue;
    try {
      index.set(id, normalize({ ...JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")), id }));
    } catch (e) {
      console.warn(`[aulas] Arquivo ignorado (JSON inválido): ${f}`, (e as Error).message);
    }
  }
}

function persist(rec: LessonRecord) {
  index.set(rec.id, rec);
  writeAtomic(fileOf(rec.id), JSON.stringify(rec, null, 2));
}

function newId() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `aula-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${randomBytes(3).toString("hex")}`;
}

export type LessonPatch = Partial<
  Pick<LessonRecord, "status" | "title" | "subject" | "topic" | "level" | "grade" | "unit" | "role" | "prerequisiteLesson" | "prerequisiteFor" | "depth" | "teacherNotes" | "analysis" | "content" | "error" | "quality" | "imageHash" | "usage" | "icon">
>;

export const lessons = {
  /** Define a ordem das aulas do sistema na biblioteca (chamado pelo registro das aulas modelo). */
  setSampleOrder(ids: string[]) {
    sampleOrder = new Map(ids.map((id, i) => [id, i]));
  },

  isValidId: (id: string) => ID_RE.test(id),

  create(input: {
    subject: string; level: string; grade?: Grade; unit?: string; role?: LessonRole; depth: Depth; teacherNotes: string; hasImage: boolean;
    quality: Quality; sourceText?: string; imageHash?: string; sample?: boolean; id?: string;
  }): LessonRecord {
    const now = new Date().toISOString();
    const rec = normalize({
      id: input.id ?? newId(),
      createdAt: now,
      updatedAt: now,
      status: "uploaded",
      subject: input.subject,
      level: input.level,
      grade: input.grade ?? inferGrade(input.level),
      unit: input.unit ?? "",
      role: input.role ?? (input.unit ? "lesson" : ""),
      depth: input.depth,
      teacherNotes: input.teacherNotes,
      hasImage: input.hasImage,
      sample: input.sample ?? false,
      quality: input.quality,
      sourceText: input.sourceText ?? "",
      imageHash: input.imageHash ?? "",
    });
    persist(rec);
    return rec;
  },

  get(id: string): LessonRecord | null {
    return ID_RE.test(id) ? (index.get(id) ?? null) : null;
  },

  list(): LessonSummary[] {
    return [...index.values()]
      .sort((a, b) => Number(a.sample) - Number(b.sample) || (a.sample ? sampleRank(a.id) - sampleRank(b.id) || a.id.localeCompare(b.id) : b.updatedAt.localeCompare(a.updatedAt)))
      .map(({ analysis: _a, content, annotations: _n, ...rest }) => ({ ...rest, stepCount: content?.steps.length ?? 0 }));
  },

  /** Aulas já existentes com a mesma imagem (questão repetida). */
  findByImageHash(hash: string, exceptId?: string): LessonRecord[] {
    if (!hash) return [];
    return [...index.values()].filter((l) => l.imageHash === hash && l.id !== exceptId);
  },

  update(id: string, patch: LessonPatch): LessonRecord {
    const cur = index.get(id);
    if (!cur) throw new Error(`Aula inexistente: ${id}`);
    const next = { ...cur, ...patch, updatedAt: new Date().toISOString() };
    persist(next);
    return next;
  },

  /** Anotação privada do professor (por etapa ou "_geral"). Texto vazio remove. */
  setAnnotation(id: string, key: string, text: string): LessonRecord {
    const cur = index.get(id);
    if (!cur) throw new Error(`Aula inexistente: ${id}`);
    const annotations = { ...cur.annotations };
    if (text.trim()) annotations[key] = text;
    else delete annotations[key];
    const next = { ...cur, annotations, updatedAt: new Date().toISOString() };
    persist(next);
    return next;
  },

  addUsage(id: string, add: Partial<UsageInfo>): LessonRecord {
    const cur = index.get(id);
    if (!cur) throw new Error(`Aula inexistente: ${id}`);
    const u = cur.usage;
    return this.update(id, {
      usage: {
        calls: u.calls + (add.calls ?? 0),
        cacheHits: u.cacheHits + (add.cacheHits ?? 0),
        inputTokens: u.inputTokens + (add.inputTokens ?? 0),
        outputTokens: u.outputTokens + (add.outputTokens ?? 0),
        costUsd: Math.round((u.costUsd + (add.costUsd ?? 0)) * 1e5) / 1e5,
      },
    });
  },

  remove(id: string) {
    index.delete(id);
    fs.rmSync(fileOf(id), { force: true });
    fs.rmSync(imagePath(id), { force: true });
  },
};

/** Migra uma única vez as aulas do SQLite da versão anterior (server/data/quadro.db). */
async function migrateLegacy() {
  const dbFile = path.join(config.legacyDataDir, "quadro.db");
  const marker = path.join(DIR, ".migrado-sqlite");
  if (!fs.existsSync(dbFile) || fs.existsSync(marker)) return;
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const db = new DatabaseSync(dbFile, { readOnly: true });
    const rows = db.prepare("SELECT * FROM lessons").all() as Record<string, string | number | null>[];
    let n = 0;
    for (const r of rows) {
      const id = String(r.id);
      if (!ID_RE.test(id) || index.has(id) || r.sample) continue;
      persist(
        normalize({
          id,
          createdAt: String(r.created_at), updatedAt: String(r.updated_at), status: r.status as LessonRecord["status"],
          title: String(r.title), subject: String(r.subject), topic: String(r.topic), level: String(r.level),
          depth: r.depth as Depth, teacherNotes: String(r.teacher_notes), hasImage: Boolean(r.has_image),
          analysis: r.analysis_json ? JSON.parse(String(r.analysis_json)) : null,
          content: r.content_json ? JSON.parse(String(r.content_json)) : null,
          error: String(r.error ?? ""),
        }),
      );
      const oldImg = path.join(config.legacyDataDir, "images", `${id}.jpg`);
      if (fs.existsSync(oldImg)) fs.copyFileSync(oldImg, imagePath(id));
      n++;
    }
    db.close();
    fs.writeFileSync(marker, new Date().toISOString());
    if (n) console.log(`[aulas] ${n} aula(s) migrada(s) do banco anterior para ${DIR}`);
  } catch (e) {
    console.warn("[aulas] Não foi possível migrar o banco anterior:", (e as Error).message);
  }
}

load();
await migrateLegacy();
