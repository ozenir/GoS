import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDate, periodName, useCategories, useCategory, useFinance, useToday, useTransactionFlags, useTransactions, type Period, type Transaction, type TransactionType } from '@/core';
import { Chip, DemoNotice, EmptyState, Segmented } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { SearchField, SelectField } from '@/ui/components/Form';
import { Glow } from '@/ui/components/Glow';
import { Icon, type IconName } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { LargeHeader, StatusStrip, TAB_BAR_SPACE } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { RecategorizeSheet } from '@/ui/domain/CategoryPicker';
import { PeriodPanel, usePeriodState } from '@/ui/domain/PeriodPicker';
import { useOpenSpace, ViewOnlyTag } from '@/ui/domain/Spaces';
import { fixedCategory } from '@/ui/domain/linked';
import { askRemoval } from '@/ui/domain/removal';
import { FLAG, TransactionRow, TYPE_LABEL, type Flag } from '@/ui/domain/TransactionRow';
import { haptic } from '@/ui/haptics';
import { useMoney } from '@/ui/money';
import { CONTENT_MAX, GUTTER, radius, space, useLayout, useTheme } from '@/ui/theme';
import { ScrollHost, Spot, useScroller } from '@/ui/tour/Spot';

type Filters = { accountId?: string; cardId?: string; categoryId?: string; type?: TransactionType; flags?: Flag; period?: Period };
type Section = { date: string; total: number; data: Transaction[] };

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList<Transaction, Section>);

/** Busca e filtros são de um espaço: contas e cartões do outro não existem neste. */
export default function Movimentacoes() {
  return <Extrato key={useOpenSpace()?.id ?? 'pessoal'} />;
}

function Extrato() {
  const { c } = useTheme();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const { money, say } = useMoney();
  const params = useLocalSearchParams<{ busca?: string; categoria?: string; conta?: string; cartao?: string; marca?: Flag }>();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({});
  const [filtering, setFiltering] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);

  // Atalhos de outras telas chegam por parâmetro e substituem os filtros atuais.
  const incoming = [params.categoria, params.conta, params.cartao, params.marca].join('|');
  const [applied, setApplied] = useState('|||');
  if (incoming !== applied) {
    setApplied(incoming);
    if (incoming !== '|||') setFilters({ categoryId: params.categoria, accountId: params.conta, cardId: params.cartao, flags: params.marca });
  }

  const list = useTransactions({ ...filters, query: query.trim() || undefined });
  const today = useToday();
  const chosen = useCategory(filters.categoryId ?? '');
  const flags = useTransactionFlags();
  const accounts = useFinance((s) => s.accounts);
  const cards = useFinance((s) => s.cards);
  const total = useFinance((s) => s.transactions.length);
  const remove = useFinance((s) => s.removeTransaction);

  const sections = useMemo<Section[]>(() => {
    const out: Section[] = [];
    for (const t of list) {
      let s = out[out.length - 1];
      if (!s || s.date !== t.date) out.push((s = { date: t.date, total: 0, data: [] }));
      s.data.push(t);
      s.total += t.type === 'receita' ? t.amount : t.type === 'despesa' ? -t.amount : 0;
    }
    return out;
  }, [list]);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.set(e.contentOffset.y); });

  const { bind, scroller } = useScroller(y);

  const erase = async (t: Transaction) => {
    const answer = await askRemoval(t);
    if (!answer) return;
    try {
      remove(t.id, { wholeInstallmentGroup: answer.whole });
      toast('Movimentação excluída');
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const drop = (key: keyof Filters) => {
    setFilters((f) => ({ ...f, [key]: undefined }));
    if (key !== 'type' && key !== 'period') router.setParams({ categoria: undefined, conta: undefined, cartao: undefined, marca: undefined });
  };
  const chips: { key: keyof Filters; label: string }[] = [
    filters.type && { key: 'type' as const, label: TYPE_LABEL[filters.type] },
    filters.period && { key: 'period' as const, label: periodName(filters.period, today) },
    filters.accountId && { key: 'accountId' as const, label: accounts.find((a) => a.id === filters.accountId)?.name ?? 'Conta' },
    filters.cardId && { key: 'cardId' as const, label: cards.find((a) => a.id === filters.cardId)?.name ?? 'Cartão' },
    filters.categoryId && { key: 'categoryId' as const, label: chosen.name },
    filters.flags && { key: 'flags' as const, label: FLAG[filters.flags].label },
  ].filter((x) => !!x);

  const wrap = { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', paddingHorizontal: GUTTER } as const;

  const header = (
    <View style={{ paddingTop: insets.top + space.md + (wide ? space.lg : 0) }}>
      <Glow top={-60} />
      <View style={[wrap, { gap: space.lg, paddingBottom: space.sm }]}>
        <LargeHeader
          title="Movimentações"
          right={
            <>
              <IconButton icon="upload" label="Importar extrato" onPress={() => router.push('/importar')} />
              <Spot id="extrato.filtros" radius={20}><IconButton icon="sliders-horizontal" label="Filtros" badge={undefined} onPress={() => setFiltering(true)} /></Spot>
            </>
          }
        />
        <ViewOnlyTag />
        <DemoNotice />
        <Spot id="extrato.busca" radius={22}><SearchField value={query} onChange={setQuery} placeholder="Buscar por nome, valor ou categoria" autoFocus={params.busca === '1'} /></Spot>
        {chips.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {chips.map((x) => <Chip key={x.key} selected label={x.label} onPress={() => setFiltering(true)} onClear={() => drop(x.key)} />)}
          </View>
        ) : null}
      </View>
      {/* Moldura do primeiro dia: as linhas são da lista e não cabem em um só elemento. */}
      {sections.length ? (
        <View pointerEvents="none" style={[wrap, { position: 'absolute', top: '100%', left: 0, right: 0, marginHorizontal: 'auto' }]}>
          <Spot id="extrato.dia" style={{ height: 52 + 64 * Math.min(3, sections[0].data.length) }}>{null}</Spot>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <AnimatedSectionList
        sections={sections}
        keyExtractor={(t) => (t as Transaction).id}
        {...bind}
        onScroll={onScroll}
        scrollEventThrottle={16}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        windowSize={9}
        contentContainerStyle={{ paddingBottom: wide ? space.xxxl : insets.bottom + TAB_BAR_SPACE }}
        ListHeaderComponent={<ScrollHost value={scroller}>{header}</ScrollHost>}
        ListEmptyComponent={
          <View style={wrap}>
            {total === 0 ? (
              <EmptyState icon="receipt-text" title="Tudo começa aqui" body="Registre o que entra e o que sai, ou importe um extrato em OFX ou CSV." action="Adicionar movimentação" onAction={() => router.push('/nova/transacao')} secondary="Importar extrato" onSecondary={() => router.push('/importar')} />
            ) : (
              <EmptyState icon="search" title="Nada encontrado" body="Tente outra palavra ou remova algum filtro." action="Limpar busca e filtros" onAction={() => { setQuery(''); setFilters({}); router.setParams({ categoria: undefined, conta: undefined, cartao: undefined, marca: undefined }); }} />
            )}
          </View>
        }
        renderSectionHeader={({ section }) => {
          const s = section as Section;
          return (
            <View style={[wrap, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md, paddingTop: space.lg, paddingBottom: space.sm }]}>
              <Txt variant="sub" accessibilityRole="header" style={{ marginLeft: space.xs }}>{formatDate(s.date, 'relativa')}</Txt>
              {s.total !== 0 ? <Txt variant="sub" tone="secondary" tabular accessibilityLabel={`Total do dia: ${say(s.total)}`} style={{ marginRight: space.lg }}>{money(s.total, { signed: true })}</Txt> : null}
            </View>
          );
        }}
        renderItem={({ item, index, section }) => {
          const t = item as Transaction;
          const last = index === (section as Section).data.length - 1;
          return (
            <View style={wrap}>
              <View style={{ backgroundColor: c.surface, overflow: 'hidden', borderTopLeftRadius: index ? 0 : radius.xl, borderTopRightRadius: index ? 0 : radius.xl, borderBottomLeftRadius: last ? radius.xl : 0, borderBottomRightRadius: last ? radius.xl : 0 }}>
                <SwipeRow onCategory={fixedCategory(t) ? undefined : () => setEditing(t)} onDelete={() => erase(t)}>
                  <View style={{ backgroundColor: c.surface }}>
                    <TransactionRow t={t} flags={flags[t.id]} first={index === 0} />
                  </View>
                </SwipeRow>
              </View>
            </View>
          );
        }}
      />
      <StatusStrip y={y} />
      <FilterSheet visible={filtering} onClose={() => setFiltering(false)} value={filters} onApply={(f) => { setFilters(f); setFiltering(false); }} />
      <RecategorizeSheet transaction={editing} onClose={() => setEditing(null)} />
    </View>
  );
}

function SwipeRow({ children, onCategory, onDelete }: { children: React.ReactNode; onCategory?: () => void; onDelete: () => void }) {
  const { c, isDark } = useTheme();
  const action = (label: string, icon: IconName, bg: string, fg: string, run: () => void, m: SwipeableMethods) => (
    <Press accessibilityLabel={label} to={1} dim={0.7} onPress={() => { m.close(); run(); }} style={{ width: 84, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: bg }}>
      <Icon name={icon} size={20} color={fg} />
      <Txt variant="micro" color={fg} maxFontSizeMultiplier={1.1}>{label}</Txt>
    </Press>
  );
  return (
    <ReanimatedSwipeable
      friction={1.6}
      rightThreshold={42}
      overshootRight={false}
      onSwipeableWillOpen={() => haptic.light()}
      renderRightActions={(_p, shift, m) => (
        <Actions shift={shift}>
          {onCategory ? action('Categoria', 'tag', c.accentSoft, c.accent, onCategory, m) : null}
          {action('Excluir', 'trash-2', isDark ? '#7A1230' : c.negative, '#FFFFFF', onDelete, m)}
        </Actions>
      )}>
      {children}
    </ReanimatedSwipeable>
  );
}

/** Só aparece durante o gesto: em repouso, a cor não vaza pelas bordas arredondadas. */
function Actions({ shift, children }: { shift: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.abs(shift.get()) > 1 ? 1 : 0 }));
  return <Animated.View style={[{ flexDirection: 'row' }, style]}>{children}</Animated.View>;
}

function FilterSheet({ visible, onClose, value, onApply }: { visible: boolean; onClose: () => void; value: Filters; onApply: (f: Filters) => void }) {
  const [draft, setDraft] = useState<Filters>(value);
  const [limited, setLimited] = useState(!!value.period);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(value);
      setLimited(!!value.period);
    }
  }
  const accounts = useFinance((s) => s.accounts);
  const cards = useFinance((s) => s.cards);
  const today = useToday();
  const categories = useCategories();
  const periods = usePeriodState('mes');
  const any = { value: '', label: 'Todas' };
  const set = (patch: Filters) => setDraft((d) => ({ ...d, ...patch }));
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Filtros"
      footer={
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button label="Limpar" kind="secondary" style={{ flex: 1 }} onPress={() => onApply({})} />
          <Button label="Aplicar" style={{ flex: 1.6 }} onPress={() => onApply({ ...draft, period: limited ? periods.period : undefined })} />
        </View>
      }>
      <View style={{ gap: space.xl }}>
        <Segmented label="Tipo" value={draft.type ?? 'todas'} onChange={(v) => set({ type: v === 'todas' ? undefined : (v as TransactionType) })} options={[{ value: 'todas', label: 'Todas' }, { value: 'despesa', label: 'Despesas' }, { value: 'receita', label: 'Receitas' }, { value: 'transferencia', label: 'Transf.' }]} />
        <View style={{ gap: space.sm }}>
          <Txt variant="sub" tone="secondary">Período{limited ? `: ${periodName(periods.period, today)}` : ''}</Txt>
          <Segmented label="Período" value={limited ? 'limitado' : 'tudo'} onChange={(v) => setLimited(v === 'limitado')} options={[{ value: 'tudo', label: 'Todo o histórico' }, { value: 'limitado', label: 'Escolher período' }]} />
          {limited ? <PeriodPanel state={periods} /> : null}
        </View>
        <Group>
          <SelectField first label="Categoria" value={draft.categoryId ?? ''} onChange={(v) => set({ categoryId: v || undefined })} options={[any, ...categories.map((x) => ({ value: x.id, label: x.name, categoryId: x.id }))]} />
          <SelectField label="Conta" value={draft.accountId ?? ''} onChange={(v) => set({ accountId: v || undefined, cardId: undefined })} options={[any, ...accounts.map((a) => ({ value: a.id, label: a.name, icon: 'wallet' }))]} />
          <SelectField label="Cartão" value={draft.cardId ?? ''} onChange={(v) => set({ cardId: v || undefined, accountId: undefined })} options={[{ value: '', label: 'Todos' }, ...cards.map((a) => ({ value: a.id, label: a.name, sub: `final ${a.last4}`, icon: 'credit-card' }))]} />
        </Group>
        <View style={{ gap: space.sm }}>
          <Txt variant="sub" tone="secondary">Mostrar apenas</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {(Object.keys(FLAG) as Flag[]).map((f) => (
              <Chip key={f} label={FLAG[f].label} icon={FLAG[f].icon} selected={draft.flags === f} onPress={() => set({ flags: draft.flags === f ? undefined : f })} />
            ))}
          </View>
        </View>
      </View>
    </Sheet>
  );
}
