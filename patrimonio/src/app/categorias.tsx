import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Spot } from '@/ui/tour/Spot';

import { type Category, isCustomId, useCategories, useCategory, useCategoryMoves, useFinance, type CategoryMove } from '@/core';
import { EmptyState, InlineError, Toggle } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { CategoryTile, ColorIcon } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { CategoryForm } from '@/ui/domain/CategoryForm';
import { useViewOnly } from '@/ui/domain/Spaces';
import { haptic } from '@/ui/haptics';
import { space, useTheme } from '@/ui/theme';

const plural = (n: number) => (n === 1 ? '1 movimentação' : `${n} movimentações`);

export default function Categorias() {
  const { c } = useTheme();
  const viewOnly = useViewOnly();
  const all = useCategories();
  const moves = useCategoryMoves();
  const own = all.filter((x) => isCustomId(x.id));
  const [form, setForm] = useState<{ editing?: Category } | null>(null);
  const [last, setLast] = useState(form);
  if (form && form !== last) setLast(form);
  const [sorting, setSorting] = useState(false);
  const waiting = moves.reduce((s, m) => s + m.ids.length, 0);
  const builtIn = (kind: Category['kind']) => all.filter((x) => x.kind === kind && !isCustomId(x.id));

  return (
    <Screen title="Categorias" right={viewOnly ? undefined : <IconButton icon="plus" label="Nova categoria" onPress={() => setForm({})} />}>
      {waiting && !viewOnly ? (
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <ColorIcon name="faisca" size={28} color={c.accent} />
            <Txt variant="headline" style={{ flex: 1 }}>{plural(waiting)} {waiting === 1 ? 'cabe' : 'cabem'} em uma categoria mais precisa</Txt>
          </View>
          <Txt variant="callout" tone="secondary">O app ganhou categorias novas. Veja a sugestão e escolha o que muda.</Txt>
          <Button label="Ver sugestão" onPress={() => setSorting(true)} />
        </Card>
      ) : null}

      {own.length ? (
        <Spot id="categorias.suas">
        <Group title="Suas categorias">
          {own.map((x, i) => <Row key={x.id} first={i === 0} leading={<CategoryTile categoryId={x.id} size={36} />} title={x.name} sub={x.kind === 'receita' ? 'Receita' : undefined} chevron={!viewOnly} onPress={viewOnly ? undefined : () => setForm({ editing: x })} />)}
        </Group>
        </Spot>
      ) : viewOnly ? null : (
        <Spot id="categorias.suas">
        <Card><EmptyState compact icon="tags" title="Falta alguma?" body="Crie uma categoria sua, com o nome, o desenho e a cor que quiser." action="Nova categoria" onAction={() => setForm({})} /></Card>
        </Spot>
      )}

      {(['despesa', 'receita'] as const).map((kind) => (
        <Group key={kind} title={kind === 'despesa' ? 'Despesas' : 'Receitas'} footer={kind === 'receita' ? 'As que já vêm no app não podem ser mudadas. Toque em uma para ver o que está nela.' : undefined}>
          {builtIn(kind).map((x, i) => <Row key={x.id} first={i === 0} leading={<CategoryTile categoryId={x.id} size={36} />} title={x.name} a11y={`${x.name}. Ver movimentações`} onPress={() => router.navigate({ pathname: '/movimentacoes', params: { categoria: x.id } })} />)}
        </Group>
      ))}

      <Sheet visible={!!form} onClose={() => setForm(null)} title={last?.editing ? 'Editar categoria' : 'Nova categoria'}>
        {last ? <CategoryForm key={`${last.editing?.id}${form ? 'a' : 'f'}`} editing={last.editing} onDone={() => setForm(null)} /> : null}
      </Sheet>
      <Sheet visible={sorting} onClose={() => setSorting(false)} title="Organizar">
        <Organize key={String(sorting)} moves={moves} onDone={() => setSorting(false)} />
      </Sheet>
    </Screen>
  );
}

function Organize({ moves: current, onDone }: { moves: CategoryMove[]; onDone: () => void }) {
  // A proposta não pode mudar sob o dedo, nem sumir enquanto a folha fecha.
  const [moves] = useState(current);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const move = useFinance((s) => s.moveToCategories);
  const chosen = moves.filter((m) => !off.has(m.categoryId));
  const total = chosen.reduce((s, m) => s + m.ids.length, 0);
  const run = () => {
    try {
      const n = move(chosen);
      haptic.success();
      toast(`${plural(n)} ${n === 1 ? 'organizada' : 'organizadas'}`);
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="callout" tone="secondary">Só a categoria muda: valores, datas e saldos continuam iguais. Se você tem limite no orçamento para a categoria antiga, reveja depois.</Txt>
      <Group>
        {moves.map((m, i) => <MoveRow key={m.categoryId} m={m} first={i === 0} on={!off.has(m.categoryId)} onChange={(on) => setOff((s) => { const n = new Set(s); if (on) n.delete(m.categoryId); else n.add(m.categoryId); return n; })} />)}
      </Group>
      <InlineError message={error} />
      <Button label={total ? `Mover ${plural(total)}` : 'Nada para mover'} disabled={!total} onPress={run} />
    </View>
  );
}

function MoveRow({ m, first, on, onChange }: { m: CategoryMove; first: boolean; on: boolean; onChange: (on: boolean) => void }) {
  const { name } = useCategory(m.categoryId);
  return <Row first={first} leading={<CategoryTile categoryId={m.categoryId} size={36} />} title={name} sub={`${plural(m.ids.length)}: ${m.examples.join(', ')}`} trailing={<Toggle label={`Mover para ${name}`} value={on} onChange={onChange} />} />;
}
