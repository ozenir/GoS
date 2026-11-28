/**
 * Preços de tabela (US$ por milhão de tokens) para estimar o custo de cada
 * aula. Leituras de cache custam ~10% da entrada; gravações, ~125%.
 * Valores de referência — confira os preços atuais no site da Anthropic.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

export interface RawUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export function estimateCost(model: string, u: RawUsage): number {
  const key = Object.keys(PRICES).find((k) => model.startsWith(k));
  const p = key ? PRICES[key] : { input: 4, output: 20 };
  const cost = (u.inputTokens * p.input + u.cacheReadTokens * p.input * 0.1 + u.cacheWriteTokens * p.input * 1.25 + u.outputTokens * p.output) / 1e6;
  return Math.round(cost * 1e5) / 1e5;
}

export function modelLabel(model: string): string {
  if (model.includes("haiku")) return "Claude Haiku 5.5";
  if (model.includes("sonnet")) return "Claude Sonnet 5.5";
  if (model.includes("opus")) return "Claude Opus 5.5";
  return model;
}
