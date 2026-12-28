import { useState } from 'react';
import { View } from 'react-native';

import { CATEGORIES, categoryById, useFinance, type CategoryKind, type Transaction } from '@/core';

import { InlineError, Toggle } from '../components/Bits';
import { Button } from '../components/Button';
import { errorMessage, toast } from '../components/Feedback';
import { Icon, iconOr } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { font, radius, space, useLayout, useTheme } from '../theme';

/** Grade de categorias: um toque escolhe. */
export function CategoryGrid({ kind, value, onChange }: { kind: CategoryKind; value?: string; onChange: (id: string) => void }) {
  const { c, cat, isDark } = useTheme();
  const { bigText } = useLayout();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Categoria" style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 }}>
      {CATEGORIES.filter((x) => x.kind === kind).map((x) => {
        const on = x.id === value;
        const color = cat(x.colorSlot);
        return (
          <View key={x.id} style={{ width: bigText ? '50%' : '33.333%', paddingHorizontal: 4 }}>
            <Press
              accessibilityRole="radio"
              accessibilityLabel={x.name}
              accessibilityState={{ checked: on }}
              feedback="select"
              onPress={() => onChange(x.id)}
              style={{ minHeight: 82, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 2, borderColor: on ? color : 'transparent', backgroundColor: on ? `${color}${isDark ? '33' : '12'}` : c.surface, alignItems: 'center', justifyContent: 'center', gap: 7, padding: 8 }}>
              <Icon name={iconOr(x.icon, 'tag')} size={24} color={color} strokeWidth={on ? 2 : 1.6} />
              <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.4} style={{ fontFamily: on ? font.bold : font.semibold }}>{x.name}</Txt>
            </Press>
          </View>
        );
      })}
    </View>
  );
}

export function RecategorizeSheet({ transaction, onClose }: { transaction: Transaction | null; onClose: () => void }) {
  // Mantém o conteúdo durante a animação de saída.
  const [last, setLast] = useState(transaction);
  if (transaction && transaction !== last) setLast(transaction);
  return (
    <Sheet visible={!!transaction} onClose={onClose} title="Mudar categoria">
      {last ? <RecategorizeBody key={last.id + last.categoryId} transaction={last} onDone={onClose} /> : null}
    </Sheet>
  );
}

function RecategorizeBody({ transaction, onDone }: { transaction: Transaction; onDone: () => void }) {
  const recategorize = useFinance((s) => s.recategorize);
  const [category, setCategory] = useState(transaction.categoryId);
  const [learn, setLearn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { c } = useTheme();
  const name = transaction.merchant || transaction.description;
  const save = () => {
    try {
      const n = recategorize(transaction.id, category, { learn });
      haptic.success();
      toast(n > 1 ? `${n} movimentações agora são ${categoryById(category).name}` : `Agora é ${categoryById(category).name}`);
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.lg }}>
      <CategoryGrid kind={transaction.type === 'receita' ? 'receita' : 'despesa'} value={category} onChange={setCategory} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg }}>
        <View style={{ flex: 1 }}>
          <Txt variant="body">Aprender para as próximas</Txt>
          <Txt variant="caption" tone="secondary">Aplica a mesma categoria a “{name}”.</Txt>
        </View>
        <Toggle label="Aprender para as próximas" value={learn} onChange={setLearn} />
      </View>
      <InlineError message={error} />
      <Button label="Salvar categoria" disabled={category === transaction.categoryId} onPress={save} />
    </View>
  );
}
