import type { Db } from '../db.ts';
import { fail } from '../errors.ts';

/**
 * O que a Central pode ajustar. Duas proteções não estão aqui de propósito, porque nunca desligam:
 * a conferência de toda resposta (saida.ts) e o isolamento da IA, que não recebe banco, rota nem ferramenta nenhuma.
 */
export interface Settings {
  /** SENTINEL: recusa pedidos indevidos e soma o risco. */ deteccao: boolean;
  /** GUARDIAN: reduz a cota e pausa a IA de uma conta sozinho. */ contencao: boolean;
  /** DECEPTION: endereços falsos que ninguém tem por que chamar. */ iscas: boolean;
  /** Perguntas por hora, em uma conta normal e em uma suspeita. */ perguntas: number; reduzida: number;
  /** A partir de quantos pontos a conta é suspeita, e a partir de quantos a IA pausa. */ suspeito: number; alto: number;
  /** Minutos de pausa. */ pausa: number;
  /** 'graves': alerta só quando a IA pausa, uma isca é tocada ou há texto suspeito nos dados. */ alertas: 'graves' | 'todos';
  /** Dias que os eventos ficam guardados. */ guarda: number;
}
const DEFAULT: Settings = { deteccao: true, contencao: true, iscas: true, perguntas: 60, reduzida: 10, suspeito: 50, alto: 80, pausa: 60, alertas: 'graves', guarda: 180 };
export const RANGE = { perguntas: [10, 120], reduzida: [3, 30], suspeito: [30, 70], alto: [60, 100], pausa: [10, 60], guarda: [30, 365] } as const;
const KEY = 'ia:ajustes';
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Um valor fora do limite, por engano ou por alguém ter mexido no arquivo, volta ao de fábrica. */
function sane(v: unknown): Settings {
  const o = isObject(v) ? v : {};
  const s: Settings = { ...DEFAULT };
  for (const k of ['deteccao', 'contencao', 'iscas'] as const) if (typeof o[k] === 'boolean') s[k] = o[k];
  for (const k of Object.keys(RANGE) as (keyof typeof RANGE)[]) { const n = o[k]; if (Number.isInteger(n) && Number(n) >= RANGE[k][0] && Number(n) <= RANGE[k][1]) s[k] = Number(n); }
  if (o.alertas === 'todos') s.alertas = 'todos';
  return s.alto > s.suspeito ? s : { ...s, suspeito: DEFAULT.suspeito, alto: DEFAULT.alto };
}
export function settings(db: Db): Settings {
  const v = db.get('SELECT valor FROM meta WHERE chave = ?', KEY)?.valor;
  try { return sane(v === undefined ? {} : JSON.parse(String(v))); } catch { return { ...DEFAULT }; }
}
const NAME: Record<keyof Settings, string> = { deteccao: 'detecção', contencao: 'contenção', iscas: 'iscas', perguntas: 'perguntas por hora', reduzida: 'cota reduzida', suspeito: 'suspeito', alto: 'alto risco', pausa: 'pausa', alertas: 'alertas', guarda: 'guarda' };
const shown = (v: unknown) => (typeof v === 'boolean' ? (v ? 'ligada' : 'desligada') : String(v));
/** Devolve o que mudou, para a auditoria. */
export function setSettings(db: Db, b: Record<string, unknown>): string {
  const old = settings(db);
  const asked = { ...old, ...Object.fromEntries(Object.entries(b).filter(([k]) => Object.hasOwn(DEFAULT, k))) };
  const next = sane(asked);
  const keys = Object.keys(DEFAULT) as (keyof Settings)[];
  if (keys.some((k) => asked[k] !== next[k])) fail(400, 'ajustes', 'Confira os valores: algum está fora do limite, ou "suspeito" não é menor que "alto risco".');
  db.run('INSERT OR REPLACE INTO meta VALUES (?, ?)', KEY, JSON.stringify(next));
  return keys.filter((k) => old[k] !== next[k]).map((k) => `${NAME[k]}: ${shown(old[k])} → ${shown(next[k])}`).join('; ') || 'nada mudou';
}
