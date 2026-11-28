import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Quality } from "@qi/shared";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const effort = (v: string | undefined, d: Effort): Effort =>
  (["low", "medium", "high", "xhigh", "max"] as const).includes(v as Effort) ? (v as Effort) : d;

/** Pasta do pacote do servidor (funciona tanto em src/ quanto no bundle dist/). */
const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Modelos. "Forte" resolve e verifica (rigor); "rápido" redige a aula (a parte
 * que mais gera texto). Para usar o Opus, defina AI_MODEL_STRONG=claude-opus-5-5.
 */
const STRONG = process.env.AI_MODEL_STRONG ?? "claude-sonnet-5-5";
const FAST = process.env.AI_MODEL_FAST ?? "claude-haiku-5-5";

export interface ModelPreset { analysis: string; lesson: string; assist: string }

export const PRESETS: Record<Quality, ModelPreset> = {
  minimum: { analysis: FAST, lesson: FAST, assist: FAST },
  balanced: { analysis: STRONG, lesson: FAST, assist: FAST },
  maximum: { analysis: STRONG, lesson: STRONG, assist: STRONG },
};

export const config = {
  port: Number(process.env.PORT ?? 8787),
  host: process.env.HOST ?? "127.0.0.1",
  /** Aulas salvas localmente (fora do Git). */
  dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(SERVER_DIR, "aulas-salvas"),
  /** Pasta do banco SQLite da versão anterior (migração automática). */
  legacyDataDir: path.join(SERVER_DIR, "data"),
  ai: {
    provider: process.env.AI_PROVIDER ?? "anthropic",
    defaultQuality: (["minimum", "balanced", "maximum"].includes(process.env.AI_QUALITY ?? "") ? process.env.AI_QUALITY : "balanced") as Quality,
    effortAnalysis: effort(process.env.AI_EFFORT_ANALYSIS, "medium"),
    effortLesson: effort(process.env.AI_EFFORT_LESSON, "medium"),
    effortAssist: effort(process.env.AI_EFFORT_ASSIST, "low"),
    /** auto: tenta saída estruturada e cai para JSON livre + validação se o provedor recusar o esquema. */
    structuredOutputs: (process.env.AI_STRUCTURED_OUTPUTS ?? "auto") as "auto" | "on" | "off",
    /** Fallback de recusa no servidor (Claude Sonnet/Opus). Desative com AI_SERVER_FALLBACK=off. */
    serverFallback: process.env.AI_SERVER_FALLBACK !== "off",
    /** Cache local de respostas da IA. Desative com AI_CACHE=off. */
    cache: process.env.AI_CACHE !== "off",
  },
  upload: {
    maxBytes: 15 * 1024 * 1024,
    maxEdge: 1568, // limite ideal de leitura da IA: menos tokens por imagem
  },
  staticDir: process.env.STATIC_DIR ? path.resolve(process.env.STATIC_DIR) : path.resolve(SERVER_DIR, "../web/dist"),
};
