import { useState } from 'react';
import { View } from 'react-native';

import { CATEGORIES, formatMonth, formatPct, useBudget, useFinance, useToday, type BudgetLine } from '@/core';
import { EmptyState, InlineError, ProgressBar, Tag } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, MoreLink, SectionHeader } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { AmountInput, MonthNav, shiftMonth } from '@/ui/components/Form';
import { CategoryTile } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { afterSheet, Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { font, radius, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Orcamento() {
  const { c } = useTheme();
  const today = useToday();
  const current = today.slice(0, 7);
  const [month, setMonth] = useState(current);
  const b = useBudget(month);
  const { money, say } = useMoney();
  const [editing, setEditing] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const missing = CATEGORIES.filter((x) => x.kind === 'despesa' && !b.lines.some((l) => l.category.id === x.id));
  const isNow = month === current;
  const over = b.lines.filter((l) => l.status === 'estourado');
  const pct = b.budget > 0 ? b.spent / b.budget : 0;

  return (
    <Screen title="Orçamento">
      <MonthNav month={month} onChange={setMonth} max={current} min={shiftMonth(current, -14)} />
      {!b.lines.length ? (
        <Card>
          <EmptyState compact icon="target" title="Defina limites para o mês" body="Comece por uma ou duas categorias, as que mais escapam do controle." action="Criar orçamento" onAction={() => setPicking(true)} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <View style={{ flex: 1 }}>
                <Txt variant="sub" tone="secondary">Gasto</Txt>
                <Money value={b.spent} variant="title" />
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Txt variant="sub" tone="secondary">{b.budget - b.spent >= 0 ? 'Ainda pode gastar' : 'Acima do limite'}</Txt>
                <Money value={Math.abs(b.budget - b.spent)} variant="title" align="right" tone={b.budget - b.spent >= 0 ? 'primary' : 'negative'} />
              </View>
            </View>
            <ProgressBar label={`${formatPct(pct, 0)} do orçamento usado`} value={pct} color={pct > 1 ? c.negative : c.accent} height={12} />
            <Txt variant="sub" tone="secondary">
              {formatPct(pct, 0)} de {money(b.budget)}.{isNow ? ` No ritmo atual, ${formatMonth(month, 'longo').split(' ')[0]} fecha em ${money(b.projected)}.` : ''}
            </Txt>
            {over.length ? <Tag tone="negative" icon="triangle-alert" label={over.length === 1 ? `${over[0].category.name} passou do limite` : `${over.length} categorias passaram do limite`} /> : null}
          </Card>

          <Spot id="orcamento.categorias" style={{ gap: space.md }}>
            <SectionHeader title="Por categoria" right={missing.length ? <MoreLink label="Adicionar" icon="plus" a11y="Adicionar categoria ao orçamento" onPress={() => setPicking(true)} /> : null} />
            {b.lines.map((l) => <Line key={l.category.id} l={l} now={isNow} onPress={() => setEditing(l.category.id)} say={say} />)}
          </Spot>
        </>
      )}

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Qual categoria?">
        <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
          {missing.map((x, i) => <Row key={x.id} first={i === 0} leading={<CategoryTile categoryId={x.id} size={36} />} title={x.name} chevron onPress={() => { setPicking(false); afterSheet(() => setEditing(x.id)); }} />)}
        </View>
      </Sheet>
      <EditSheet categoryId={editing} initial={b.lines.find((l) => l.category.id === editing)?.budget ?? 0} onClose={() => setEditing(null)} />
    </Screen>
  );
}

function Line({ l, now, onPress, say }: { l: BudgetLine; now: boolean; onPress: () => void; say: (v: number) => string }) {
  const { c, cat } = useTheme();
  const { money } = useMoney();
  const over = l.status === 'estourado';
  const color = over ? c.negative : cat(l.category.colorSlot);
  return (
    <Press accessibilityLabel={`${l.category.name}: gasto ${say(l.spent)} de ${say(l.budget)}, ${over ? 'acima do orçamento' : `restam ${say(l.remaining)}`}. Editar limite`} to={0.985} onPress={onPress}>
      <Card style={{ gap: space.md, padding: space.lg, borderRadius: radius.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <CategoryTile categoryId={l.category.id} />
          <View style={{ flex: 1 }}>
            <Txt variant="headline">{l.category.name}</Txt>
            <Txt variant="sub" tone="secondary">{money(l.spent)} de {money(l.budget)}</Txt>
          </View>
          <Txt variant="headline" tone={over ? 'negative' : 'primary'} style={{ fontFamily: font.bold }}>{formatPct(l.usedPct, 0)}</Txt>
        </View>
        <ProgressBar value={l.usedPct} color={color} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
          <Txt variant="caption" tone={over ? 'negative' : 'secondary'}>{over ? `${money(-l.remaining)} acima` : `Restam ${money(l.remaining)}`}</Txt>
          {now ? <Txt variant="caption" tone={!over && l.projected > l.budget ? 'warning' : 'secondary'}>Previsão {money(l.projected)}</Txt> : null}
        </View>
      </Card>
    </Press>
  );
}

function EditSheet({ categoryId, initial, onClose }: { categoryId: string | null; initial: number; onClose: () => void }) {
  const [last, setLast] = useState(categoryId);
  if (categoryId && categoryId !== last) setLast(categoryId);
  const name = CATEGORIES.find((x) => x.id === last)?.name ?? '';
  return (
    <Sheet visible={!!categoryId} onClose={onClose} title={`Limite para ${name.toLowerCase()}`}>
      {last ? <EditBody key={`${last}${categoryId ? 'a' : 'f'}`} id={last} initial={initial} onDone={onClose} /> : null}
    </Sheet>
  );
}

function EditBody({ id, initial, onDone }: { id: string; initial: number; onDone: () => void }) {
  const setBudget = useFinance((s) => s.setBudget);
  const [amount, setAmount] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const save = (value: number) => {
    try {
      setBudget(id, value);
      haptic.success();
      toast(value ? 'Limite salvo' : 'Limite removido');
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.md }}>
      <AmountInput label="Limite mensal" value={amount} onChange={setAmount} autoFocus />
      <Txt variant="sub" tone="secondary" align="center">por mês</Txt>
      <InlineError message={error} />
      <Button label="Salvar limite" disabled={amount <= 0 || amount === initial} onPress={() => save(amount)} />
      {initial > 0 ? <Button kind="plain" label="Remover limite" onPress={() => save(0)} /> : null}
    </View>
  );
}
