/**
 * Cache local de respostas da IA (aulas-salvas/.cache). A chave é um hash de
 * tudo que influencia a resposta (versão dos prompts, modelo, imagem/enunciado,
 * nível, observações). Questões idênticas não gastam créditos de novo.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { config } from "./config.ts";

const DIR = path.join(config.dataDir, ".cache");
fs.mkdirSync(DIR, { recursive: true });

export function hashOf(...parts: unknown[]): string {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 40);
}

export function cacheGet<T>(kind: string, key: string): T | null {
  if (!config.ai.cache) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, `${kind}-${key}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}

export function cacheSet(kind: string, key: string, data: unknown) {
  if (!config.ai.cache) return;
  const file = path.join(DIR, `${kind}-${key}.json`);
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(data));
  fs.renameSync(`${file}.tmp`, file);
}
