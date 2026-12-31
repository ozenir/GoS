import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from '../components/Card';
import { CategoryTile, Icon, type IconName } from '../components/Icon';
import { Press } from '../components/Press';
import { Rich } from '../components/Rich';
import { Txt } from '../components/Txt';
import { font, radius, space, useLayout, useTheme } from '../theme';

/** O exemplo que acompanha a pergunta e reage ao que a pessoa responde. */
export function Example({ label = 'Exemplo', text, children }: { label?: string; text: string; children?: ReactNode }) {
  const { c } = useTheme();
  return (
    <Card level={0} style={{ gap: space.md, backgroundColor: c.accentSoft }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="lightbulb" size={16} color={c.accent} strokeWidth={2} />
        <Txt variant="caption" tone="accent" style={{ fontFamily: font.bold }}>{label}</Txt>
      </View>
      {children}
      <Txt variant="sub"><Rich text={text} variant="sub" /></Txt>
    </Card>
  );
}

export interface Part { label: string; value: number; color: string; text: string }
/** Uma barra repartida, com legenda: o nome e o valor nunca dependem só da cor. */
export function Meter({ parts, total, height = 14 }: { parts: Part[]; total?: number; height?: number }) {
  const { c } = useTheme();
  const shown = parts.filter((p) => p.value > 0);
  const sum = shown.reduce((s, p) => s + p.value, 0);
  const all = Math.max(total ?? 0, sum, 1);
  return (
    <View style={{ gap: space.md }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 2, height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: c.glassTrack }}>
        {shown.map((p) => <View key={p.label} style={{ flexGrow: 0, flexShrink: 1, flexBasis: `${(p.value / all) * 100}%`, minWidth: 3, backgroundColor: p.color }} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: 6 }}>
        {shown.map((p) => (
          <View key={p.label} accessible accessibilityLabel={`${p.label}: ${p.text}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: p.color }} />
            <Txt variant="caption" tone="secondary">{p.label} <Txt variant="caption" tabular style={{ fontFamily: font.semibold }}>{p.text}</Txt></Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Colunas simples para comparar poucos valores. */
export function Bars({ items, height = 76 }: { items: { label: string; value: number; text?: string; color?: string }[]; height?: number }) {
  const { c } = useTheme();
  const top = Math.max(1, ...items.map((i) => i.value));
  return (
    <View accessible accessibilityLabel={items.map((i) => `${i.label}${i.text ? `: ${i.text}` : ''}`).join(', ')} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: items.length > 6 ? 5 : space.md }}>
      {items.map((i, k) => (
        <View key={k} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          {i.text ? <Txt variant="caption" fit tabular maxFontSizeMultiplier={1.1} style={{ fontFamily: font.semibold }}>{i.text}</Txt> : null}
          <View style={{ width: '100%', maxWidth: 56, height: Math.max(4, (i.value / top) * height), borderRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: i.color ?? c.accent }} />
          <Txt variant="micro" tone="secondary" fit maxFontSizeMultiplier={1.1} align="center">{i.label}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Desenhos repetidos, um por pessoa ou por mês. */
export function Crowd({ items, size = 34 }: { items: { icon: IconName; color: string }[]; size?: number }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.slice(0, 14).map((x, i) => (
        <View key={i} style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: `${x.color}26`, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={size * 0.56} color={x.color} strokeWidth={1.9} /></View>
      ))}
    </View>
  );
}

export interface ChoiceOption<T extends string> { value: T; label: string; sub?: string; icon: IconName; slot?: number; /** Usa a ilustração da categoria no lugar do ícone. */ categoryId?: string }
/** Respostas para tocar. Em grade quando são curtas, uma por linha quando precisam de explicação. */
export function Choices<T extends string>({ options, value, onPick, grid, multi }: { options: readonly ChoiceOption<T>[]; value: readonly T[]; onPick: (v: T) => void; grid?: boolean; multi?: boolean }) {
  const { c, cat } = useTheme();
  const { bigText, width } = useLayout();
  const two = grid && !bigText && width >= 340;
  return (
    <View accessibilityRole={multi ? undefined : 'radiogroup'} style={{ flexDirection: two ? 'row' : 'column', flexWrap: two ? 'wrap' : 'nowrap', gap: space.md }}>
      {options.map((o, i) => {
        const on = value.includes(o.value);
        const color = cat(o.slot ?? i);
        return (
          <Press
            key={o.value}
            to={0.98}
            feedback="select"
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.sub ? `${o.label}. ${o.sub}` : o.label}
            onPress={() => onPick(o.value)}
            style={{
              ...(two ? { flexGrow: 1, flexBasis: '44%' } : null), flexDirection: 'row', alignItems: 'center', gap: two ? 10 : space.md, minHeight: 60, paddingHorizontal: two ? 10 : space.md, paddingVertical: 10,
              borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1.6, borderColor: on ? c.accent : c.hairline, backgroundColor: on ? c.accentSoft : c.surface,
            }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: o.categoryId ? undefined : `${color}22` }}>{o.categoryId ? <CategoryTile categoryId={o.categoryId} size={38} /> : <Icon name={o.icon} size={23} color={color} />}
              {on && two ? <View style={{ position: 'absolute', right: -6, bottom: -6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, borderWidth: 2, borderColor: c.surface }}><Icon name="check" size={11} color={c.surface} strokeWidth={3.4} /></View> : null}
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Txt variant={two ? 'callout' : 'headline'} style={{ fontFamily: font.semibold }}>{o.label}</Txt>
              {o.sub ? <Txt variant="sub" tone="secondary">{o.sub}</Txt> : null}
            </View>
            {on && !two ? <Icon name="circle-check" size={20} color={c.accent} strokeWidth={2.2} /> : null}
          </Press>
        );
      })}
    </View>
  );
}

export function Stepper({ label, sub, icon, slot = 0, value, onChange, min = 0, max = 12, first }: { label: string; sub?: string; icon: IconName; slot?: number; value: number; onChange: (v: number) => void; min?: number; max?: number; first?: boolean }) {
  const { c, cat } = useTheme();
  const button = (name: 'minus' | 'plus', to: number, text: string) => (
    <Press accessibilityLabel={text} feedback="select" disabled={to < min || to > max} onPress={() => onChange(to)} to={0.9} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill, opacity: to < min || to > max ? 0.35 : 1 }}>
      <Icon name={name} size={20} strokeWidth={2.2} />
    </Press>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.hairline }}>
      <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: `${cat(slot)}22` }}><Icon name={icon} size={21} color={cat(slot)} strokeWidth={1.9} /></View>
      <View style={{ flex: 1 }}>
        <Txt variant="headline">{label}</Txt>
        {sub ? <Txt variant="caption" tone="secondary">{sub}</Txt> : null}
      </View>
      {button('minus', value - 1, `Menos: ${label}`)}
      <Txt variant="title2" tabular align="center" accessibilityLabel={`${label}: ${value}`} style={{ minWidth: 26 }}>{String(value)}</Txt>
      {button('plus', value + 1, `Mais: ${label}`)}
    </View>
  );
}
