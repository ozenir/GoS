import { useState } from 'react';
import { View } from 'react-native';

import {
  categoryById, cdbToMatch, DEBT_NAMES, debtLines, diagnose, formatDate, formatMonth, formatPct, freshTreasury, investOptions, monthsAhead, planIncome, type PlanAnswers, type PlanChange, type PlanGroup, type PlanNote, type PlanProposal, proposals,
  recommended, reserveMonths, STYLE_NAMES, toFuture, useFinance, useToday, type PlanStyle,
} from '@/core';

import { Tag } from '../components/Bits';
import { Button } from '../components/Button';
import { Card, Divider, Group, SectionHeader } from '../components/Card';
import { AmountInput } from '../components/Form';
import { CategoryTile, ColorIcon, Icon, type IconName } from '../components/Icon';
import { Press } from '../components/Press';
import { Rich } from '../components/Rich';
import { Row } from '../components/Rows';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { monthsText } from '../domain/format';
import { Money, useMoney } from '../money';
import { font, radius, space, useLayout, useTheme } from '../theme';
import { Balloon } from './Balloon';
import { Choices, Meter } from './visuals';

const useMarket = () => { const investments = useFinance((s) => s.investments); const rates = useFinance((s) => s.rates); return { investments, rates }; };

// ───────────── Retrato ─────────────

const TONE: Record<PlanNote['tone'], { icon: IconName; order: number }> = { urgente: { icon: 'triangle-alert', order: 0 }, atencao: { icon: 'circle-alert', order: 1 }, bom: { icon: 'circle-check', order: 2 }, ideia: { icon: 'lightbulb', order: 3 } };
export function DiagnosisView({ a, caption }: { a: PlanAnswers; caption: string }) {
  const { c, cat } = useTheme();
  const { money, mask, tint } = useMoney();
  const market = useMarket();
  const [all, setAll] = useState(false);
  const d = diagnose(a, market);
  const notes = [...d.notes].sort((x, y) => TONE[x.tone].order - TONE[y.tone].order);
  const color = { urgente: c.negative, atencao: c.warning, bom: c.positive, ideia: c.accent };
  const soft = { urgente: c.negativeSoft, atencao: c.warningSoft, bom: c.positiveSoft, ideia: c.accentSoft };
  const shown = all ? notes : notes.slice(0, 4);
  return (
    <>
      <Balloon pose={d.left < 0 || !d.income ? 'surpresa' : 'legal'} caption={caption} title={!d.income ? 'Hora de proteger o que tem' : d.left < 0 ? 'Hoje falta dinheiro no mês' : 'Este é o seu mês hoje'}>
        <View style={{ gap: 2 }}>
          <Txt variant="sub" tone="secondary">{d.left < 0 ? 'Falta por mês' : 'Deveria sobrar por mês'}</Txt>
          <Money value={Math.abs(d.left)} variant="largeTitle" color={tint('resultado', d.left)} />
          <Txt variant="sub" tone="secondary">Entram {money(d.income)} e saem {money(d.spent)}</Txt>
        </View>
        <Meter total={d.income} parts={[
          { label: 'Essencial', value: d.essentials, color: cat(2), text: money(d.essentials, { compact: true }) }, { label: 'Escolhas', value: d.wants, color: cat(5), text: money(d.wants, { compact: true }) },
          { label: 'Parcelas', value: d.debts, color: cat(3), text: money(d.debts, { compact: true }) }, { label: 'Sobra', value: Math.max(0, d.left), color: cat(4), text: money(Math.max(0, d.left), { compact: true }) },
        ]} />
      </Balloon>
      <SectionHeader title="O que eu percebi" />
      {shown.map((n) => (
        <Card key={n.id} style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: soft[n.tone] }}><Icon name={TONE[n.tone].icon} size={20} color={color[n.tone]} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Txt variant="headline">{n.title}</Txt>
            <Txt variant="sub" tone="secondary"><Rich text={mask(n.text)} variant="sub" /></Txt>
          </View>
        </Card>
      ))}
      {notes.length > shown.length ? <Button kind="secondary" label={`Ver mais ${notes.length - shown.length}`} onPress={() => setAll(true)} /> : null}
    </>
  );
}

// ───────────── Propostas ─────────────

export function ProposalsView({ a, style, onStyle, set, caption }: { a: PlanAnswers; style: PlanStyle; onStyle: (s: PlanStyle) => void; set: (p: Partial<PlanAnswers>) => void; caption: string }) {
  const { c, cat } = useTheme();
  const { money } = useMoney();
  const today = useToday();
  const market = useMarket();
  const all = proposals(a, today, market);
  const rec = recommended(a, market);
  const p = all.find((x) => x.style === style)!;
  const rescue = all.every((x) => x.gap > 0);
  const future = toFuture(p) + p.yearly;
  const life = p.limits.filter((l) => !l.essential).reduce((s, l) => s + l.limit, 0);
  const base = p.limits.filter((l) => l.essential).reduce((s, l) => s + l.limit, 0);
  return (
    <>
      <Balloon pose={rescue ? 'surpresa' : 'moeda'} caption={caption} title={rescue ? 'Primeiro, fechar o mês' : 'Três caminhos para você'}
        body={rescue
          ? `Mesmo cortando tudo que dá, ainda faltam **${money(p.gap)}** por mês. Este é o plano de resgate: menos gasto agora, e uma conversa com quem você deve.`
          : `Os três fecham o mês e **cada real tem destino**. Eu começaria pelo **${STYLE_NAMES[rec.style]}**. ${rec.why}`} />
      {rescue ? null : (
        <Choices value={[style]} onPick={onStyle} options={all.map((x, i) => ({
          value: x.style, label: x.style === rec.style ? `${STYLE_NAMES[x.style]} · recomendado` : STYLE_NAMES[x.style], icon: (['folha', 'balanca', 'foguete'] as const)[i], slot: [4, 0, 1][i],
          sub: `${money(toFuture(x))} por mês para o futuro. ${x.cuts ? `Corta ${money(x.cuts)}.` : 'Sem cortes.'}`,
        }))} />
      )}

      <Card style={{ gap: space.md }}>
        <SectionHeader title="Para onde vai cada real" />
        <Meter total={p.income} height={18} parts={[
          { label: 'Essencial', value: base, color: cat(2), text: money(base, { compact: true }) }, { label: 'Escolhas', value: life, color: cat(5), text: money(life, { compact: true }) },
          { label: 'Parcelas', value: p.debtPay, color: cat(3), text: money(p.debtPay, { compact: true }) }, { label: 'Livre', value: p.slack, color: cat(7), text: money(p.slack, { compact: true }) },
          { label: 'Futuro', value: future, color: cat(4), text: money(future, { compact: true }) },
        ]} />
        <Txt variant="caption" tone="secondary">{p.gap ? `Somando tudo, passa da renda em ${money(p.gap)}.` : `Somando tudo, dá exatamente ${money(p.income)}.`}{p.slack ? ' O valor livre é a folga do mês: use sem culpa ou guarde.' : ''}</Txt>
      </Card>

      <Future a={a} p={p} />
      <Road a={a} p={p} />
      <Limits p={p} a={a} set={set} />
      <Places a={a} p={p} set={set} />
      <Txt variant="caption" tone="tertiary">Contas feitas no seu aparelho com o que você informou. São uma referência de planejamento, não uma recomendação de produto. Os prazos podem mudar com imprevistos, juros e inflação.</Txt>
    </>
  );
}

const monthText = (d: string) => formatMonth(d.slice(0, 7), 'longo');
const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));

function Future({ a: x, p: q }: { a: PlanAnswers; p: PlanProposal }) {
  const { cat } = useTheme();
  const { money, tint } = useMoney();
  const market = useMarket();
  const worst = debtLines(x, market).filter((l) => l.expensive).sort((m, n) => n.rate - m.rate)[0];
  const debt = worst && x.debts.find((d) => d.id === worst.id);
  const rows: { key: string; icon: IconName; color: string; title: string; sub: string; value: number }[] = [];
  if (q.extraDebt && debt) rows.push({ key: 'd', icon: 'flame', color: cat(3), title: 'Adiantar a dívida cara', sub: `${DEBT_NAMES[debt.kind]}, além do que já paga`, value: q.extraDebt });
  if (q.reserve) rows.push({ key: 'r', icon: 'boia', color: cat(4), title: 'Reserva de emergência', sub: `Até ${money(q.reserveTarget)}, ${reserveMonths(x)} meses do essencial`, value: q.reserve });
  for (const g of q.goals) {
    rows.push({
      key: g.goal.id, icon: 'alvo', color: cat(6), title: g.goal.name, value: g.monthly,
      sub: g.monthly ? `Pronta em ${g.date ? monthText(g.date) : 'data incerta'}${g.late ? `, depois do que você queria. No prazo, seriam ${money(g.needed)}` : ', no prazo'}` : g.later ? `Começa em ${formatMonth(g.later.from.slice(0, 7))} com ${money(g.later.monthly)} por mês${g.date ? ` e fica pronta em ${monthText(g.date)}` : ''}` : 'Espera o mês fechar',
    });
  }
  if (q.yearly) rows.push({ key: 'a', icon: 'calendar-days', color: cat(5), title: 'Contas do ano', sub: 'IPVA, IPTU e o que mais vier', value: q.yearly });
  if (q.invest) rows.push({ key: 'i', icon: 'sprout', color: cat(7), title: 'Investir para o futuro', sub: 'O que sobra depois de tudo garantido', value: q.invest });
  if (!rows.length) return null;
  return <Group title="Todo mês, para o seu futuro">{rows.map((r, i) => <Row key={r.key} first={i === 0} icon={r.icon} iconColor={r.color} title={r.title} sub={r.sub} value={r.value ? money(r.value) : 'Depois'} valueColor={r.value ? tint(r.key === 'd' ? 'divida' : r.key === 'a' ? 'despesa' : 'investido', r.value) : undefined} />)}</Group>;
}

/** O que acontece, em ordem, se a pessoa seguir o plano. */
function Road({ a: x, p: q }: { a: PlanAnswers; p: PlanProposal }) {
  const { c } = useTheme();
  const today = useToday();
  const market = useMarket();
  const stops: { n: number; text: string }[] = [];
  const costly = debtLines(x, market).some((l) => l.expensive);
  if (costly && q.debtFree) stops.push({ n: q.debtFree, text: 'Você se livra da dívida cara' });
  if (q.starterReady) stops.push({ n: q.starterReady, text: 'Um mês inteiro garantido na reserva' });
  if (q.reserveReady) stops.push({ n: q.reserveReady, text: `Reserva completa: ${reserveMonths(x)} meses de tranquilidade` });
  for (const g of q.goals) if (g.date) stops.push({ n: Math.max(1, monthsBetween(today, g.date)), text: `${g.goal.name} ${g.goal.kind === 'viagem' ? 'paga antes de ir' : 'conquistada'}` });
  if (!stops.length) return null;
  stops.sort((m, n) => m.n - n.n);
  return (
    <Card style={{ gap: space.lg }}>
      <SectionHeader title="Seguindo este plano" />
      {stops.map((s, i) => (
        <View key={s.text} style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={i === stops.length - 1 ? 'flag' : 'check'} size={14} color={c.accent} /></View>
            {i < stops.length - 1 ? <View style={{ flex: 1, width: 2, minHeight: 14, marginBottom: -space.lg, backgroundColor: c.accentSoft }} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="headline">{s.text}</Txt>
            <Txt variant="sub" tone="secondary">Em {monthsText(s.n)}, {monthText(monthsAhead(today, s.n))}</Txt>
          </View>
        </View>
      ))}
    </Card>
  );
}

function Limits({ p, a, set }: { p: PlanProposal; a: PlanAnswers; set: (x: Partial<PlanAnswers>) => void }) {
  const { c } = useTheme();
  const { width } = useLayout();
  const { money } = useMoney();
  const [open, setOpen] = useState<string | null>(null);
  const [value, setValue] = useState(0);
  const edited = Object.keys(a.edits).length > 0;
  const line = p.limits.find((l) => l.categoryId === open);
  const list = (title: string, essential: boolean) => {
    const rows = p.limits.filter((l) => l.essential === essential);
    return rows.length ? (
      <Group title={title}>
        {rows.map((l, i) => {
          const less = l.now - l.limit;
          return (
            <Row key={l.categoryId} first={i === 0} leading={<CategoryTile categoryId={l.categoryId} size={36} />} title={categoryById(l.categoryId).name} value={money(l.limit)}
              sub={l.edited ? 'Definido por você' : less > 0 ? `${money(less)} a menos` : 'Como está hoje'} trailing={width < 360 ? undefined : <Icon name="pencil" size={16} color={c.textTertiary} />}
              a11y={`${categoryById(l.categoryId).name}, limite de ${money(l.limit)}. Tocar para mudar`} onPress={() => { setValue(l.limit); setOpen(l.categoryId); }} />
          );
        })}
      </Group>
    ) : null;
  };
  return (
    <>
      {list('Limites do essencial', true)}
      {list('Limites das escolhas', false)}
      {edited ? <Button kind="secondary" icon="refresh-cw" label="Voltar aos limites sugeridos" onPress={() => set({ edits: {} })} /> : null}
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={line ? categoryById(line.categoryId).name : ''}
        footer={<Button label="Usar este limite" onPress={() => { if (open) set({ edits: { ...a.edits, [open]: value } }); setOpen(null); }} />}>
        <AmountInput label="Limite do mês" value={value} onChange={setValue} />
        <Txt variant="sub" tone="secondary" align="center">{line ? `Hoje você gasta ${money(line.now)}. O que mudar aqui vai para os seus objetivos, ou sai deles.` : ''}</Txt>
      </Sheet>
    </>
  );
}

/** Onde deixar o dinheiro de cada objetivo, com as taxas que o app buscou na internet. */
function Places({ a, p, set }: { a: PlanAnswers; p: PlanProposal; set: (x: Partial<PlanAnswers>) => void }) {
  const { c } = useTheme();
  const { money } = useMoney();
  const today = useToday();
  const market = useMarket();
  const [pick, setPick] = useState('');
  const aims = [
    ...(p.reserve || a.saved ? [{ id: 'reserva', label: 'Reserva', aim: { kind: 'reserva' as const, saved: a.saved, monthly: p.reserve, months: Math.max(6, Math.min(60, p.reserveReady ?? 12)) } }] : []),
    ...p.goals.filter((g) => g.monthly > 0).map((g) => ({ id: g.goal.id, label: g.goal.name, aim: { kind: g.goal.kind, saved: g.goal.saved, monthly: g.monthly, months: Math.max(2, g.date ? monthsBetween(today, g.date) : g.goal.months) } })),
    ...(p.invest ? [{ id: 'investir', label: 'Futuro', aim: { kind: 'patrimonio' as const, saved: 0, monthly: p.invest, months: 60 } }] : []),
  ];
  if (!aims.length || !planIncome(a)) return null;
  const now = aims.find((x) => x.id === pick) ?? aims[0];
  const options = investOptions(now.aim, today, market);
  const best = options[0];
  const match = best.place.assetClass === 'cdb' ? null : cdbToMatch(best, now.aim, today, market);
  const goal = a.goals.find((g) => g.id === now.id);
  const worst = options[options.length - 1];
  const treasury = freshTreasury(market.rates, today);
  return (
    <Card style={{ gap: space.md }}>
      <SectionHeader title="Onde deixar esse dinheiro" sub="Comparado por mim, já sem imposto" />
      {aims.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {aims.map((x) => (
            <Press key={x.id} accessibilityRole="radio" accessibilityState={{ checked: x === now }} accessibilityLabel={x.label} feedback="select" onPress={() => setPick(x.id)} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: x === now ? c.ink : c.fill }}>
              <Txt variant="sub" color={x === now ? c.onInk : c.text} style={{ fontFamily: font.semibold }}>{x.label}</Txt>
            </Press>
          ))}
        </View>
      ) : null}
      <View>
        {options.map((o, i) => {
          const chosen = goal?.place && goal.place.assetClass === o.place.assetClass && goal.place.rateLabel === o.place.rateLabel;
          return (
            <View key={o.name}>
              {i ? <Divider inset={0} /> : null}
              <Press disabled={!goal} to={0.99} accessibilityLabel={`${o.name}, ${o.place.rateLabel ?? ''}, rende ${formatPct(o.net)} ao ano${goal ? '. Tocar para usar nesta meta' : ''}`} onPress={() => goal && set({ goals: a.goals.map((g) => (g.id === goal.id ? { ...g, place: chosen ? undefined : o.place } : g)) })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                    <Txt variant="headline">{o.name}</Txt>
                    {i === 0 ? <Tag label="Rende mais" tone="positive" style={{ alignSelf: 'center' }} /> : null}
                    {chosen ? <Tag label="Escolhido" tone="accent" style={{ alignSelf: 'center' }} /> : null}
                  </View>
                  <Txt variant="caption" tone="secondary">{[o.place.rateLabel, o.due ? `vence em ${formatDate(o.due)}` : null, o.daily ? 'resgate a qualquer dia' : 'fica preso até o fim'].filter(Boolean).join(' · ')}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt variant="headline" tabular>{formatPct(o.net)}</Txt>
                  <Txt variant="caption" tone="secondary">ao ano</Txt>
                </View>
              </Press>
            </View>
          );
        })}
      </View>
      <Txt variant="sub"><Rich variant="sub" text={`Em ${monthsText(now.aim.months)}, ${best.name} deixaria **${money(best.end)}**, e ${worst.name.toLowerCase()}, **${money(worst.end)}**.${match ? ` No seu banco, um CDB só empata se pagar **${match}% do CDI** ou mais.` : ''}`} /></Txt>
      <Txt variant="caption" tone="tertiary">
        {`Taxas do Banco Central de ${formatDate(market.rates.asOf)}${treasury ? ` e do Tesouro Direto de ${formatDate(treasury.asOf)}` : ''}. CDB, LCI e LCA usam uma taxa comum, para você comparar com a oferta do seu banco. Eles têm garantia do FGC até R$ 250 mil por instituição.${treasury ? ' Nem todo título do Tesouro aceita novas aplicações: confira no site antes.' : ''}`}
      </Txt>
    </Card>
  );
}

// ───────────── Confirmar ─────────────

const GROUPS: Record<PlanGroup, { title: string; icon: IconName; slot: number }> = {
  limites: { title: 'Orçamento do mês', icon: 'chart-pie', slot: 0 }, metas: { title: 'Metas', icon: 'alvo', slot: 6 }, dividas: { title: 'Dívidas', icon: 'hand-coins', slot: 3 },
  contas: { title: 'Contas e investimentos', icon: 'wallet', slot: 2 }, agenda: { title: 'Renda no calendário', icon: 'calendar-days', slot: 4 },
};
export function ConfirmView({ changes, on, onToggle }: { changes: PlanChange[]; on: ReadonlySet<PlanGroup>; onToggle: (g: PlanGroup) => void }) {
  const { c, cat } = useTheme();
  const { money } = useMoney();
  const swapped = changes.filter((x) => x.group === 'limites' && x.status === 'muda').length;
  return (
    <>
      {(Object.keys(GROUPS) as PlanGroup[]).map((g) => {
        const list = changes.filter((x) => x.group === g && x.status !== 'igual');
        if (!list.length) return null;
        const ok = on.has(g);
        const total = list.reduce((s, x) => s + x.amount, 0);
        return (
          <Card key={g} padded={false} style={{ opacity: ok ? 1 : 0.6 }}>
            <Press accessibilityRole="checkbox" accessibilityState={{ checked: ok }} accessibilityLabel={GROUPS[g].title} feedback="select" to={0.99} onPress={() => onToggle(g)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}><ColorIcon name={GROUPS[g].icon} size={24} color={cat(GROUPS[g].slot)} /></View>
              <View style={{ flex: 1 }}>
                <Txt variant="headline">{GROUPS[g].title}</Txt>
                <Txt variant="sub" tone="secondary">{g === 'limites' ? `${list.length} categorias, ${money(total)} por mês` : list.length === 1 ? '1 item' : `${list.length} itens`}</Txt>
              </View>
              <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: ok ? 0 : 2, borderColor: c.textTertiary, backgroundColor: ok ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{ok ? <Icon name="check" size={17} color={c.surface} /> : null}</View>
            </Press>
            {ok && g !== 'limites' ? list.map((x) => (
              <View key={x.key}>
                <Divider inset={space.lg} />
                <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="callout">{x.label}</Txt>
                    <Txt variant="caption" tone="secondary">{[x.detail, x.status === 'muda' ? 'Atualiza o que já existe' : null].filter(Boolean).join('. ')}</Txt>
                  </View>
                  <Txt variant="callout" tabular>{g === 'metas' ? (x.amount ? `${money(x.amount)}/mês` : 'Depois') : money(x.amount)}</Txt>
                </View>
              </View>
            )) : null}
          </Card>
        );
      })}
      {swapped && on.has('limites') ? <Txt variant="sub" tone="warning">{swapped === 1 ? 'Um limite que você já tinha muda' : `${swapped} limites que você já tinha mudam`} de valor.</Txt> : null}
    </>
  );
}
