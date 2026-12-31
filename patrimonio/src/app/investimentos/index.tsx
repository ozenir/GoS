import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatDate, formatMonth, formatPct, institutionById, ipcaYear, useFinance, useInvestments, usePortfolio } from '@/core';
import { Donut, LegendItem, MultiLine, StackedBar } from '@/ui/charts';
import { EmptyState, Segmented } from '@/ui/components/Bits';
import { Card, Group, MoreLink, SectionHeader } from '@/ui/components/Card';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { BankBadge } from '@/ui/domain/Bank';
import { signedPct } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { font, radius, space, useLayout, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

/** Posição fixa por classe de ativo, para a cor nunca mudar quando a carteira muda. */
const CLASS_SLOT = { cdb: 0, tesouro: 1, lci_lca: 2, fundos: 3, acoes: 4, etf: 5, fii: 6, cripto: 7, poupanca: 8 } as const;

import { when } from '@/ui/domain/when';

export default function Investimentos() {
  const { cat, c } = useTheme();
  const { width, bigText } = useLayout();
  const p = usePortfolio();
  const investments = useInvestments();
  const rates = useFinance((s) => s.rates);
  const { money, say, tint } = useMoney();
  const [split, setSplit] = useState<'classe' | 'instituicao'>('classe');
  const [slice, setSlice] = useState<string | null>(null);

  if (!investments.length) {
    return <Screen title="Investimentos"><Spot id="investimentos.vazio"><EmptyState icon="chart-line" title="Sua carteira em um só lugar" body="Cadastre CDBs, Tesouro, ações, fundos e mais. O app compara com o CDI e a inflação." action="Adicionar investimento" onAction={() => router.push('/nova/investimento')} /></Spot></Screen>;
  }

  const lines = [
    { key: 'portfolio' as const, label: 'Carteira', color: cat(0), values: p.benchmark.map((b) => b.portfolio) },
    { key: 'cdi' as const, label: 'CDI', color: cat(1), values: p.benchmark.map((b) => b.cdi), dashed: true },
    { key: 'ipca' as const, label: 'IPCA', color: cat(4), values: p.benchmark.map((b) => b.ipca), dashed: true },
  ];
  const months = Math.max(0, p.benchmark.length - 1);
  const ahead = p.returnYear - p.cdiYear;
  const level = Math.abs(ahead) < 0.0005;
  const points = formatPct(Math.abs(ahead)).replace('%', '').replace(',0', '').trim();
  const parts = split === 'classe'
    ? p.byClass.map((x) => ({ key: x.assetClass as string, label: x.label, value: x.total, color: cat(CLASS_SLOT[x.assetClass]), share: x.share }))
    : p.byInstitution.map((x, i) => ({ key: x.institution.id, label: x.institution.name, value: x.total, color: cat(i), share: x.share }));
  const picked = parts.find((x) => x.key === slice);
  const pick = (key: string) => { haptic.select(); setSlice((k) => (k === key ? null : key)); };
  const growth = [
    { key: 'a', label: 'Aportes', hint: 'o que você colocou', value: p.growth.contributions, color: cat(2) },
    { key: 'r', label: 'Rendimentos', hint: 'juros e proventos', value: p.growth.income, color: cat(7) },
    { key: 'v', label: 'Variação de preço', hint: 'valorização dos ativos', value: p.growth.priceChange, color: cat(5) },
  ];
  const total = growth.reduce((s, g) => s + g.value, 0);
  const lead = [...growth].sort((a, b) => b.value - a.value)[0];
  const size = Math.min(180, Math.max(140, (Math.min(width, 460) - 96) * 0.46));
  const stacked = bigText || width < 350;

  return (
    <Screen title="Investimentos">
      <View>
        <Txt variant="callout" tone="secondary">Valor atual</Txt>
        <Money value={p.current} means="investido" variant="hero" />
        <Txt variant="callout" tone="secondary" color={tint('resultado', p.gain)} style={{ fontFamily: font.semibold }}>{money(p.gain, { signed: true })} ({signedPct(p.returnTotal)})</Txt>
        <Txt variant="callout" tone="secondary">sobre {money(p.invested)} aplicados</Txt>
      </View>

      {p.since ? (
      <Spot id="investimentos.retorno">
      <Card padded={false} style={{ flexDirection: 'row' }}>
        {[{ l: 'No mês', v: p.returnMonth }, { l: p.span.replace(/^./, (x) => x.toUpperCase()).replace(/\/\d\d(\d\d)$/, '/$1'), v: p.returnYear }, { l: p.realReturnYear < 0 ? 'Abaixo da inflação' : 'Acima da inflação', v: p.realReturnYear }].map((x, i) => (
          <View key={x.l} accessible accessibilityLabel={`${x.l}: ${signedPct(x.v)}`} style={{ flex: 1, alignItems: 'center', paddingVertical: space.lg, paddingHorizontal: 6, gap: 3, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.hairline }}>
            <Txt variant="caption" tone="secondary" align="center" numberOfLines={stacked ? 2 : 1}>{x.l}</Txt>
            <Txt variant="headline" style={{ fontFamily: font.bold }} color={tint('resultado', x.v)}>{signedPct(x.v)}</Txt>
          </View>
        ))}
      </Card>
      </Spot>
      ) : null}
      {p.unknown.length || !p.since ? (
        <Txt variant="sub" tone="secondary">{p.unknown.length
          ? `${p.unknown.length > 2 ? `${p.unknown.length} investimentos ficam` : `${p.unknown.join(' e ')} ${p.unknown.length > 1 ? 'ficam' : 'fica'}`} fora da rentabilidade: informe a taxa ou atualize o valor para comparar com o CDI e a inflação.`
          : 'A comparação com o CDI e a inflação começa no próximo dia de rendimento.'}</Txt>
      ) : null}

      {months > 0 ? (
        <Spot id="investimentos.cdi">
        <Card style={{ gap: space.md }}>
          <SectionHeader title={level ? 'Junto com o CDI' : ahead > 0 ? 'Acima do CDI' : 'Abaixo do CDI'} sub={level ? `Praticamente empatada ${p.span}` : `${points} ${points === '1' ? 'ponto' : 'pontos'} ${ahead > 0 ? 'a mais' : 'a menos'} ${p.span}`} />
          <MultiLine
            series={lines}
            ticks={p.benchmark.map((b) => formatMonth(b.month).slice(0, 3))}
            precision={100}
            formatAxis={(v) => signedPct((v - 100) / 100, 0)}
            axisWidth={42}
            summary={`Rentabilidade ${p.span}: carteira ${signedPct(p.returnYear)}, CDI ${signedPct(p.cdiYear)}, IPCA ${signedPct(p.ipcaYear)}.`}
            readout={(i) => (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: 6 }}>
                {lines.map((l) => <LegendItem key={l.key} line color={l.color} label={l.label} value={signedPct((l.values[i] - 100) / 100)} />)}
              </View>
            )}
          />
        </Card>
        </Spot>
      ) : null}

      <Spot id="investimentos.taxas">
      <Card style={{ gap: space.md }}>
        <SectionHeader title="Taxas oficiais" sub={`Banco Central, ${formatDate(rates.asOf)}`} />
        <View style={{ flexDirection: 'row' }}>
          {[{ l: 'Selic', d: 'ao ano', v: rates.selic }, { l: 'CDI', d: 'ao ano', v: rates.cdiYear }, { l: 'IPCA', d: '12 meses', v: ipcaYear(rates) }].map((x) => (
            <View key={x.l} accessible accessibilityLabel={`${x.l}: ${formatPct(x.v, 2)} ${x.d === '12 meses' ? 'em 12 meses' : x.d}`} style={{ flex: 1, gap: 2 }}>
              <Txt variant="caption" tone="secondary">{x.l}</Txt>
              <Txt variant="headline" fit tabular style={{ fontFamily: font.bold }}>{formatPct(x.v, 2)}</Txt>
              <Txt variant="caption" tone="secondary">{x.d}</Txt>
            </View>
          ))}
        </View>
        <Txt variant="caption" tone="secondary">{`IPCA do IBGE até ${formatMonth(rates.ipcaUntil, 'longo')}. ${rates.checkedAt ? `Conferido ${when(Date.parse(rates.checkedAt))}. ` : ''}O app confere ao abrir e a cada 5 horas de uso.`}</Txt>
      </Card>
      </Spot>

      {months > 0 ? (
        <Spot id="investimentos.crescimento">
        <Card style={{ gap: space.lg }}>
          <SectionHeader title="De onde veio o crescimento" sub={`${money(total, { signed: true })} ${p.span}`} />
          <StackedBar height={16} label={growth.map((g) => `${g.label} ${say(g.value)}`).join(', ')} parts={growth} />
          <View style={{ gap: space.md }}>
            {growth.map((g) => (
              <View key={g.key} accessible accessibilityLabel={`${g.label}: ${say(g.value)}`} style={{ flexDirection: 'row', flexWrap: bigText ? 'wrap' : 'nowrap', alignItems: 'center', gap: bigText ? space.xs : space.md }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: g.color }} />
                <View style={{ flex: bigText ? undefined : 1, width: bigText ? '88%' : undefined }}>
                  <Txt variant="callout">{g.label}</Txt>
                  <Txt variant="caption" tone="secondary">{g.hint}</Txt>
                </View>
                <Txt variant="callout" tabular color={tint(g.key === 'a' ? 'investido' : 'resultado', g.value)} style={{ fontFamily: font.semibold }}>{money(g.value, { signed: true })}</Txt>
              </View>
            ))}
          </View>
          {total > 0 ? <Txt variant="sub" tone="secondary">{lead.key === 'a' ? 'Seu patrimônio cresce principalmente porque você está poupando.' : lead.key === 'r' ? 'Seus rendimentos já são o principal motor do crescimento.' : 'A valorização dos ativos puxou o crescimento. Ela pode oscilar.'}</Txt> : null}
        </Card>
        </Spot>
      ) : null}

      <Spot id="investimentos.distribuicao">
      <Card style={{ gap: space.lg }}>
        <SectionHeader title="Distribuição" />
        <Segmented label="Distribuição por" value={split} onChange={(v) => { setSplit(v); setSlice(null); }} options={[{ value: 'classe', label: 'Por classe' }, { value: 'instituicao', label: 'Por instituição' }]} />
        <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: space.lg }}>
          <Donut parts={parts} size={size} thickness={size * 0.2} active={picked?.key} onPick={pick} summary={parts.map((x) => `${x.label} ${formatPct(x.share, 0)}`).join(', ')}>
            <Txt variant="micro" tone="secondary" align="center" numberOfLines={1} maxFontSizeMultiplier={1}>{picked?.label ?? (parts.length === 1 ? '1 tipo' : `${parts.length} ${split === 'classe' ? 'classes' : 'bancos'}`)}</Txt>
            {picked ? <Money value={picked.value} means="investido" compact variant="sub" align="center" maxFontSizeMultiplier={1} style={{ width: '100%', fontFamily: font.bold }} /> : null}
          </Donut>
          <View style={{ flex: stacked ? undefined : 1, width: stacked ? '100%' : undefined, }}>
            {parts.map((x) => (
              <Press key={x.key} accessibilityLabel={`${x.label}: ${formatPct(x.share)}, ${say(x.value)}`} accessibilityState={{ selected: picked?.key === x.key }} onPress={() => pick(x.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingHorizontal: 6, borderRadius: radius.sm, backgroundColor: picked?.key === x.key ? c.fill : 'transparent' }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.color }} />
                <Txt variant="sub" numberOfLines={2} style={{ flex: 1 }}>{x.label}</Txt>
                <Txt variant="sub" tone="secondary" tabular>{formatPct(x.share, 0)}</Txt>
              </Press>
            ))}
          </View>
        </View>
      </Card>
      </Spot>

      <View style={{ gap: space.md }}>
        <SectionHeader title="Seus investimentos" right={<MoreLink label="Adicionar" icon="plus" href="/nova/investimento" a11y="Adicionar investimento" />} />
        <Group>
          {[...investments].sort((a, b) => b.currentValue - a.currentValue).map((x, i) => {
            const gain = x.invested > 0 ? (x.currentValue - x.invested) / x.invested : 0;
            return (
              <Row
                key={x.id}
                first={i === 0}
                leading={<BankBadge institutionId={x.institutionId} />}
                title={x.name}
                sub={institutionById(x.institutionId).name}
                chevron={false}
                a11y={`${x.name}, ${say(x.currentValue)}, ${signedPct(gain)}`}
                onPress={() => router.push(`/investimentos/${x.id}`)}
                value={bigText ? `${money(x.currentValue)} (${signedPct(gain)})` : undefined}
                trailing={bigText ? undefined :
                  <View style={{ alignItems: 'flex-end' }}>
                    <Txt variant="callout" color={tint('investido', x.currentValue)} tabular style={{ fontFamily: font.semibold }}>{money(x.currentValue)}</Txt>
                    <Txt variant="caption" tabular tone="secondary" color={tint('resultado', gain)}>{signedPct(gain)}</Txt>
                  </View>
                }
              />
            );
          })}
        </Group>
      </View>
    </Screen>
  );
}
