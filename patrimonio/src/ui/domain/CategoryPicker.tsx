import { useState } from 'react';
import { View } from 'react-native';

import { type Category, type CategoryKind, normalizeText, type Transaction, useCategories, useCategory, useFinance } from '@/core';

import { InlineError, Toggle } from '../components/Bits';
import { Button } from '../components/Button';
import { MoreLink } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { SearchField } from '../components/Form';
import { CategoryTile, Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { font, radius, space, useLayout, useTheme } from '../theme';
import { CategoryForm } from './CategoryForm';
import { capitalize } from './format';

/** Grade de categorias: um toque escolhe. */
function Grid({ items, value, onChange, children }: { items: readonly Category[]; value?: string; onChange: (id: string) => void; children?: React.ReactNode }) {
  const { c, cat, isDark } = useTheme();
  const { bigText, compact } = useLayout();
  const width = bigText ? '50%' : '33.333%';
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Categoria" style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 }}>
      {items.map((x) => {
        const on = x.id === value;
        const color = cat(x.colorSlot);
        return (
          <View key={x.id} style={{ width, paddingHorizontal: 4 }}>
            <Press
              accessibilityRole="radio"
              accessibilityLabel={x.name}
              accessibilityState={{ checked: on }}
              feedback="select"
              onPress={() => onChange(x.id)}
              style={{ minHeight: 98, flex: 1, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 2, borderColor: on ? color : 'transparent', backgroundColor: on ? `${color}${isDark ? '33' : '12'}` : c.surface, alignItems: 'center', justifyContent: 'center', gap: 7, padding: compact ? 3 : 8 }}>
              <CategoryTile categoryId={x.id} size={46} />
              <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.4} style={{ fontFamily: on ? font.bold : font.semibold, ...(compact && !bigText ? { fontSize: 11.2, letterSpacing: -0.2 } : null) }}>{x.name}</Txt>
            </Press>
          </View>
        );
      })}
      {children ? <View style={{ width, paddingHorizontal: 4 }}>{children}</View> : null}
    </View>
  );
}

const SHORT = 5;
/** Quantas das últimas movimentações dizem o que a pessoa mais usa. */
const RECENT = 150;

/** No formulário: as que a pessoa mais usa e, em "Todas", o resto. Com mais de vinte opções, a grade inteira esconderia os outros campos. */
export function CategoryField({ kind, value, onChange }: { kind: CategoryKind; value?: string; onChange: (id: string) => void }) {
  const { c } = useTheme();
  const all = useCategories(kind);
  const [open, setOpen] = useState(false);
  // Medido ao abrir: a ordem não pode mudar enquanto a pessoa escolhe.
  const [use] = useState(() => {
    const n = new Map<string, number>();
    for (const t of useFinance.getState().transactions.filter((x) => x.type !== 'transferencia').slice(-RECENT)) n.set(t.categoryId, (n.get(t.categoryId) ?? 0) + 1);
    return n;
  });
  const short = [...all].sort((a, b) => (use.get(b.id) ?? 0) - (use.get(a.id) ?? 0)).slice(0, SHORT);
  const chosen = all.find((x) => x.id === value);
  const shown = chosen && !short.includes(chosen) ? [chosen, ...short.slice(0, -1)] : short;
  return (
    <>
      <Grid items={shown} value={value} onChange={onChange}>
        <Press
          accessibilityLabel="Todas as categorias"
          feedback="select"
          onPress={() => setOpen(true)}
          style={{ minHeight: 98, flex: 1, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 2, borderColor: 'transparent', backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', gap: 7, padding: 8 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}><Icon name="ellipsis" size={24} color={c.textSecondary} strokeWidth={2.2} /></View>
          <Txt variant="caption" align="center" maxFontSizeMultiplier={1.4} style={{ fontFamily: font.semibold }}>Todas</Txt>
        </Press>
      </Grid>
      <CategorySheet visible={open} onClose={() => setOpen(false)} kind={kind} value={value} onPick={(id) => { onChange(id); setOpen(false); }} />
    </>
  );
}

/** Busca, todas as categorias e a criação de uma nova, tudo na mesma folha. */
function Chooser({ kind, value, onChange, creating, onCreating, without }: { kind: CategoryKind; value?: string; onChange: (id: string) => void; creating: boolean; onCreating: (v: boolean) => void; without?: ReadonlySet<string> }) {
  const all = useCategories(kind).filter((x) => !without?.has(x.id));
  const [query, setQuery] = useState('');
  const q = normalizeText(query);
  const found = q ? all.filter((x) => ` ${normalizeText(x.name)}`.includes(` ${q}`)) : all;
  if (creating) return <CategoryForm kind={kind} name={found.length ? '' : capitalize(query.trim())} onCancel={() => onCreating(false)} onDone={(id) => { onCreating(false); setQuery(''); if (id) onChange(id); }} />;
  return (
    <View style={{ gap: space.md }}>
      <SearchField value={query} onChange={setQuery} placeholder="Buscar categoria" />
      {found.length ? <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><MoreLink icon="plus" label="Nova categoria" onPress={() => onCreating(true)} /></View> : null}
      {found.length ? <Grid items={found} value={value} onChange={onChange} /> : (
        <View style={{ gap: space.md, paddingVertical: space.lg }}>
          <Txt variant="callout" tone="secondary" align="center">Nenhuma categoria com esse nome.</Txt>
          <Button kind="secondary" icon="plus" label={`Criar “${capitalize(query.trim())}”`} onPress={() => onCreating(true)} />
        </View>
      )}
    </View>
  );
}

export function CategorySheet({ visible, onClose, kind, value, onPick, without, title = 'Categoria' }: { visible: boolean; onClose: () => void; kind: CategoryKind; value?: string; onPick: (id: string) => void; without?: ReadonlySet<string>; title?: string }) {
  const [creating, setCreating] = useState(false);
  const [was, setWas] = useState(visible);
  if (visible !== was) { setWas(visible); if (visible) setCreating(false); }
  return (
    <Sheet visible={visible} onClose={onClose} title={creating ? 'Nova categoria' : title}>
      <Chooser key={String(was)} kind={kind} value={value} onChange={onPick} creating={creating} onCreating={setCreating} without={without} />
    </Sheet>
  );
}

/** O que vai mudar de categoria e o que fazer com a escolha. `save` devolve quantas movimentações mudaram. */
export interface CategoryTarget {
  id: string;
  kind: CategoryKind;
  categoryId: string;
  /** Com ela, a pessoa pode pedir para repetir a escolha no que tem o mesmo nome. */
  learnAs?: string;
  note?: string;
  without?: ReadonlySet<string>;
  save: (categoryId: string, learn: boolean) => number | void;
}

/** A escolha de aprender fica acima da grade; o botão, sempre à vista no rodapé. */
export function ChangeCategorySheet({ target, onClose }: { target: CategoryTarget | null; onClose: () => void }) {
  const { c } = useTheme();
  // Mantém o conteúdo durante a animação de saída.
  const [last, setLast] = useState(target);
  const [was, setWas] = useState(target?.id);
  const [category, setCategory] = useState(target?.categoryId ?? '');
  const [creating, setCreating] = useState(false);
  const [learn, setLearn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { name: chosen } = useCategory(category);
  if (target?.id !== was) {
    setWas(target?.id);
    if (target) { setLast(target); setCategory(target.categoryId); setCreating(false); setLearn(true); setError(null); }
  }
  const save = () => {
    if (!last) return;
    try {
      const n = last.save(category, learn) ?? 1;
      haptic.success();
      toast(n > 1 ? `${n} movimentações agora são ${chosen}` : `Agora é ${chosen}`);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Sheet
      visible={!!target}
      onClose={onClose}
      title={creating ? 'Nova categoria' : 'Mudar categoria'}
      footer={creating ? undefined : <View style={{ gap: space.md }}><InlineError message={error} /><Button label="Salvar categoria" disabled={category === last?.categoryId} onPress={save} /></View>}>
      {last ? (
        <View style={{ gap: space.lg }}>
          {creating ? null : last.learnAs ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg }}>
              <View style={{ flex: 1 }}>
                <Txt variant="body">Aprender para as próximas</Txt>
                <Txt variant="caption" tone="secondary">Aplica a mesma categoria a “{last.learnAs}”.</Txt>
              </View>
              <Toggle label="Aprender para as próximas" value={learn} onChange={setLearn} />
            </View>
          ) : last.note ? <Txt variant="callout" tone="secondary">{last.note}</Txt> : null}
          <Chooser key={last.id} kind={last.kind} value={category} onChange={setCategory} creating={creating} onCreating={setCreating} without={last.without} />
        </View>
      ) : null}
    </Sheet>
  );
}

export function RecategorizeSheet({ transaction: t, onClose }: { transaction: Transaction | null; onClose: () => void }) {
  const recategorize = useFinance((s) => s.recategorize);
  return <ChangeCategorySheet target={t && { id: t.id, kind: t.type === 'receita' ? 'receita' : 'despesa', categoryId: t.categoryId, learnAs: t.merchant || t.description, save: (id, learn) => recategorize(t.id, id, { learn }) }} onClose={onClose} />;
}
