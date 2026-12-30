import type { State } from '../state.ts';
import { checkTrail, deliver, judge, pruneAlerts, reportOutage, scan } from './alerts.ts';
import { HEALTH, sampler } from './health.ts';

const DAY = 86_400_000;
/** O endereço público responde? Só o que o instalador gravou, sem seguir desvios, e só interessa se foi este servidor. */
async function reach(address: string): Promise<boolean> {
  try {
    const r = await fetch(`${address}/v1/saude`, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
    return r.ok && (await r.json() as { app?: string }).app === 'patrimonio';
  } catch { return false; }
}

/** Chamado a cada minuto: mede a cada cinco, procura o que merece alerta e avisa. */
export function openWatch(ctx: State, probe = reach): { tick(now: number): Promise<void> } {
  const sample = sampler(ctx);
  let busy = false;
  let checked = 0;
  return {
    async tick(now) {
      if (busy) return;
      busy = true;
      try {
        const last = Number(ctx.central.get('SELECT MAX(quando) AS t FROM central_saude WHERE quando <= ?', now)?.t ?? 0);
        if (now - last >= HEALTH.every - 5_000) {
          const address = ctx.address();
          const answers = address.startsWith('https://') ? await probe(address) : null;
          sample(now, answers);
          if (last && now - last > HEALTH.gap) reportOutage(ctx.central, last, now);
          judge(ctx, now);
        }
        if (now - checked >= DAY || now < checked) { checked = now; checkTrail(ctx, now); pruneAlerts(ctx.central, now); }
        scan(ctx, now);
        deliver(ctx, now);
      } catch (e) {
        ctx.log(`vigia: ${(e as { code?: string }).code ?? (e as Error).message}`);
      } finally { busy = false; }
    },
  };
}
