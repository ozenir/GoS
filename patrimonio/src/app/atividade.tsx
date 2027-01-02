import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { activity, type AuditItem, type AuditPage } from '@/core';
import { InlineError, Skeleton } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { detailText, eventText } from '@/ui/domain/accountText';
import { useAttempt } from '@/ui/domain/useAttempt';
import { day, when } from '@/ui/domain/when';
import { useTheme } from '@/ui/theme';

/** Atividade da própria conta ou, para quem administra, de toda a organização. */
export default function Atividade() {
  const whole = useLocalSearchParams<{ tudo?: string }>().tudo === '1';
  const { c } = useTheme();
  const [page, setPage] = useState<AuditPage | null>(null);
  const { busy, error, attempt } = useAttempt();
  const load = useCallback(async (before?: number) => {
    const r = await activity(whole, before);
    setPage((old) => ({ eventos: before && old ? [...old.eventos, ...r.eventos] : r.eventos, mais: r.mais }));
  }, [whole]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void attempt(load); }, [load]);

  const days = new Map<string, AuditItem[]>();
  for (const e of page?.eventos ?? []) { const d = day(e.quando); days.set(d, [...(days.get(d) ?? []), e]); }
  const about = (e: AuditItem) => [whole ? e.quem ?? 'sem conta' : null, e.alvo ? `para ${e.alvo}` : null, detailText(e.detalhe), e.aparelho, e.ip].filter(Boolean).join(' · ');

  return (
    <Screen title={whole ? 'Auditoria' : 'Atividade da conta'} demoNotice={false}>
      <Txt variant="body" tone="secondary">{whole ? 'Entradas, mudanças de senha, de função e de acesso de toda a organização. Não inclui finanças, e ninguém pode editar ou apagar estes registros. São guardados por seis meses.' : 'O que aconteceu na sua conta nos últimos seis meses. Se algo não foi você, troque a senha.'}</Txt>
      <InlineError message={error} />
      {!page && !error ? <Skeleton height={240} /> : null}
      {[...days].map(([d, items]) => (
        <Group key={d} title={d === day(Date.now()) ? 'Hoje' : d}>
          {items.map((e, i) => {
            const t = eventText(e);
            return <Row key={e.id} first={i === 0} icon={t.icon} iconColor={e.ok ? undefined : c.negative} title={t.title} sub={about(e)} value={when(e.quando).slice(-5)} />;
          })}
        </Group>
      ))}
      {page?.mais ? <Button kind="secondary" label="Mostrar mais" busy={busy} onPress={() => attempt(() => load(page.eventos.at(-1)?.id))} /> : null}
    </Screen>
  );
}
