/**
 * Taxas do Tesouro Direto, publicadas pelo próprio Tesouro em dados abertos. É a única consulta que o servidor faz por aqui: endereço fixo,
 * sem nada de quem pediu, e do que volta só passam datas e números conferidos. A IA não participa.
 */
export interface Title { kind: 'selic' | 'ipca' | 'prefixado'; due: string; rate: number }
export interface Treasury { asOf: string; titles: Title[] }
export interface Market { treasury(now: number): Promise<Treasury | null>; /** Troca a busca nos testes. */ read: () => Promise<string> }

const SOURCE = 'https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv';
const HEADER = 'Tipo Titulo;Data Vencimento;Data Base;Taxa Compra Manha;';
const KINDS: Record<string, Title['kind']> = { 'Tesouro Selic': 'selic', 'Tesouro IPCA+': 'ipca', 'Tesouro Prefixado': 'prefixado' };
/** O arquivo tem vinte anos e vai do dia mais novo ao mais antigo: o começo basta. */
const ENOUGH = 64_000;
const WAIT = 15_000;
const EVERY = 6 * 3_600_000;
const RETRY = 15 * 60_000;
const OLD = 15 * 86_400_000;

const iso = (d: string): string | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d);
  const t = m ? `${m[3]}-${m[2]}-${m[1]}` : '';
  const at = Date.parse(`${t}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(t) ? t : null;
};

/** Lê só o dia mais recente. Formato diferente do esperado é o mesmo que não ter resposta. */
export function parseTreasury(text: string, now: number): Treasury | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (!lines[0]?.startsWith(HEADER)) return null;
  // A última linha pode ter vindo pela metade.
  const rows = lines.slice(1, -1).flatMap((l) => {
    const [name, dueText, dayText, rateText] = l.split(';');
    const kind = Object.hasOwn(KINDS, name) ? KINDS[name] : null;
    if (!kind || !/^-?\d{1,2},\d{2}$/.test(rateText ?? '')) return [];
    const due = iso(dueText);
    const day = iso(dayText);
    const rate = Math.round(Number(rateText.replace(',', '.')) * 100) / 10_000;
    return due && day && rate > -0.05 && rate < 0.5 ? [{ kind, due, day, rate }] : [];
  });
  const asOf = rows.reduce((a, r) => (r.day > a ? r.day : a), '');
  const age = now - Date.parse(`${asOf}T00:00:00Z`);
  if (!asOf || age > OLD || age < -86_400_000) return null;
  return { asOf, titles: rows.filter((r) => r.day === asOf && r.due > asOf).slice(0, 60).map(({ kind, due, rate }) => ({ kind, due, rate })) };
}

async function readStart(): Promise<string> {
  const r = await fetch(SOURCE, { redirect: 'error', signal: AbortSignal.timeout(WAIT), headers: { accept: 'text/csv' } });
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
  const parts: Uint8Array[] = [];
  let size = 0;
  // Sair do laço cancela o resto do arquivo.
  for await (const c of r.body) { parts.push(c); size += c.length; if (size >= ENOUGH) break; }
  return Buffer.concat(parts).subarray(0, ENOUGH).toString('latin1');
}

export function openMarket(log: (m: string) => void): Market {
  let known: Treasury | null = null;
  let checked = -Infinity;
  let tried = -Infinity;
  let running: Promise<void> | null = null;
  const market: Market = {
    read: readStart,
    async treasury(now) {
      if (!running && now - checked >= EVERY && now - tried >= RETRY) {
        tried = now;
        running = market.read().then((t) => {
          const next = parseTreasury(t, now);
          if (!next) throw new Error('formato inesperado');
          known = next;
          checked = now;
        }).catch((e: unknown) => log(`Tesouro Direto: consulta sem resposta (${e instanceof Error ? e.message.slice(0, 80) : 'erro'}).`)).finally(() => { running = null; });
      }
      if (running) await running;
      return known && now - Date.parse(`${known.asOf}T00:00:00Z`) <= OLD ? known : null;
    },
  };
  return market;
}
