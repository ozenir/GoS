import { useState } from 'react';
import { Platform, View } from 'react-native';

import { type Exported, exportReport, REPORTS, type ReportFormat, type ReportKind } from '@/core';
import { InlineError, Notice, Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { errorMessage } from '@/ui/components/Feedback';
import type { IconName } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { ExportResult } from '@/ui/domain/ExportResult';
import { PeriodPicker, periodText, usePeriodState } from '@/ui/domain/PeriodPicker';
import { haptic } from '@/ui/haptics';
import { space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const ICON: Record<ReportKind, IconName> = { mensal: 'file-chart-column', transacoes: 'receipt-text', categorias: 'chart-pie', patrimonio: 'landmark', investimentos: 'chart-line', orcamento: 'target' };

export default function Relatorios() {
  const { c } = useTheme();
  const state = usePeriodState('mes');
  const [kind, setKind] = useState<ReportKind>('mensal');
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<Exported | null>(null);
  const run = async () => {
    // Na web o arquivo sai na hora, e a folha de compartilhar do iPhone às vezes não avisa que fechou: o botão não pode ficar esperando.
    setBusy(Platform.OS !== 'web');
    setError(null);
    setOut(null);
    try {
      setOut(await exportReport(kind, format, state.period));
      haptic.success();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen title="Relatórios" footer={<View style={{ gap: space.md }}><InlineError message={error} /><ExportResult value={out} onChange={setOut} onError={(e) => setError(errorMessage(e))} /><Button label={`Exportar em ${{ pdf: 'PDF', xlsx: 'Excel', csv: 'CSV' }[format]}`} icon="download" busy={busy} onPress={run} /></View>}>
      <Group><Row first icon="file-text" iconColor={c.accent} title="Relatório mensal" sub="Leia o resumo do mês aqui no app" href="/relatorio-mensal" /></Group>
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="sub" tone="secondary" style={{ marginLeft: space.lg }}>Período</Txt>
          <Txt variant="sub" tone="secondary">{periodText(state.period)}</Txt>
        </View>
        <PeriodPicker state={state} />
      </View>
      <Spot id="relatorios.tipos" style={{ gap: space.xl }}>
      <Group title="O que exportar">
        {REPORTS.map((r, i) => <Row key={r.kind} first={i === 0} icon={ICON[r.kind]} title={r.label} sub={r.description} selected={kind === r.kind} onPress={() => { haptic.select(); setKind(r.kind); }} />)}
      </Group>
      <Segmented label="Formato" value={format} onChange={setFormat} options={[{ value: 'pdf', label: 'PDF' }, { value: 'xlsx', label: 'Excel' }, { value: 'csv', label: 'CSV' }]} />
      </Spot>
      <Notice icon="shield-check">O arquivo é criado no aparelho. Só sai daqui se você compartilhar.</Notice>
    </Screen>
  );
}
