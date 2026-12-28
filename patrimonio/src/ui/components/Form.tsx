import { useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { formatDate, formatMoney, formatMonth, useToday, type Cents, type DateISO } from '@/core';

import { font, radius, space, type, useTheme } from '../theme';
import { haptic } from '../haptics';
import { Button } from './Button';
import { Divider } from './Card';
import { CategoryTile, Icon, iconOr, Tile } from './Icon';
import { Press } from './Press';
import { Row } from './Rows';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

const INPUT_CAP = 1.5;

function FieldShell({ label, children, first, onPress, onFocusField, a11y, error }: { label: string; children: ReactNode; first?: boolean; onPress?: () => void; /** A linha inteira leva ao campo, não só o texto à direita. */ onFocusField?: () => void; a11y?: string; error?: string }) {
  const inner = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, paddingHorizontal: space.lg, paddingVertical: 8, minHeight: 54 }}>
      <Txt variant="body" tone="secondary" style={{ flexShrink: 0 }}>{label}</Txt>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120, minHeight: 36, justifyContent: 'center' }}>{children}</View>
      {error ? <Txt variant="caption" tone="negative" style={{ width: '100%', paddingBottom: 4 }}>{error}</Txt> : null}
    </View>
  );
  return (
    <View>
      {first ? null : <Divider />}
      {onPress ? <Press to={1} dim={0.6} accessibilityLabel={a11y ?? label} onPress={onPress}>{inner}</Press> : <Pressable accessible={false} focusable={false} onPress={onFocusField}>{inner}</Pressable>}
    </View>
  );
}

function useInputStyle() {
  const { c } = useTheme();
  const { cap: _cap, lineHeight: _lh, ...body } = type.body;
  return { ...body, color: c.text, textAlign: 'right' as const, paddingVertical: 8, minHeight: 40, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', width: '100%' } as object) : null) };
}

export function TextField({ label, value, onChange, first, error, ...rest }: { label: string; value: string; onChange: (v: string) => void; first?: boolean; error?: string } & Omit<TextInputProps, 'onChange' | 'value'>) {
  const { c, isDark } = useTheme();
  const input = useInputStyle();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <FieldShell label={label} first={first} error={error} onFocusField={() => ref.current?.focus()}>
      <TextInput
        ref={ref}
        returnKeyType="done"
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholderTextColor={c.textTertiary}
        selectionColor={c.accent}
        cursorColor={c.accent}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        maxFontSizeMultiplier={INPUT_CAP}
        {...rest}
        style={input}
      />
    </FieldShell>
  );
}

const digits = (t: string) => Number(t.replace(/\D/g, '').slice(0, 13) || '0');

/** Dinheiro digitado da direita para a esquerda, como no caixa eletrônico: nunca há centavos ambíguos. */
export function MoneyField({ label, value, onChange, first, error }: { label: string; value: Cents; onChange: (v: Cents) => void; first?: boolean; error?: string }) {
  return (
    <TextField
      label={label}
      first={first}
      error={error}
      value={value ? formatMoney(value) : ''}
      placeholder={formatMoney(0)}
      keyboardType="number-pad"
      onChange={(t) => onChange(digits(t))}
    />
  );
}

export function NumberField({ label, value, onChange, suffix, ...rest }: { label: string; value: string; onChange: (v: string) => void; suffix?: string; first?: boolean; error?: string; placeholder?: string }) {
  return <TextField label={suffix ? `${label} (${suffix})` : label} value={value} onChange={(t) => onChange(t.replace(/[^\d.,]/g, ''))} keyboardType="decimal-pad" {...rest} />;
}

/** Fração a partir de "12,5" → 0.125. */
export const parsePct = (t: string) => {
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n / 100 : 0;
};
export const parseIntSafe = (t: string) => {
  const n = parseInt(t, 10);
  return Number.isFinite(n) ? n : 0;
};

/** Entrada principal de valor: número grande no centro. */
export function AmountInput({ value, onChange, autoFocus, color, label = 'Valor' }: { value: Cents; onChange: (v: Cents) => void; autoFocus?: boolean; color?: string; label?: string }) {
  const { c, isDark } = useTheme();
  const text = formatMoney(value).replace(/ /g, ' ');
  const size = text.length <= 9 ? 52 : text.length <= 12 ? 44 : text.length <= 15 ? 36 : 30;
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
      <TextInput
        accessibilityLabel={label}
        autoFocus={autoFocus}
        value={text}
        onChangeText={(t) => onChange(digits(t))}
        selection={{ start: text.length, end: text.length }}
        keyboardType="number-pad"
        keyboardAppearance={isDark ? 'dark' : 'light'}
        caretHidden
        contextMenuHidden
        maxFontSizeMultiplier={1.15}
        style={{ width: '100%', textAlign: 'center', fontFamily: font.bold, fontSize: size, letterSpacing: -1.4, minHeight: 68, paddingVertical: 0, color: value === 0 ? c.textTertiary : (color ?? c.text), ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }}
      />
    </View>
  );
}

export interface Option { value: string; label: string; sub?: string; icon?: string; color?: string; /** Usa a ilustração da categoria no lugar do ícone. */ categoryId?: string }

export function SelectField({ label, value, options, onChange, first, placeholder = 'Escolher', error, emptyHint }: { label: string; value: string | undefined; options: Option[]; onChange: (v: string) => void; first?: boolean; placeholder?: string; error?: string; emptyHint?: string }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <FieldShell label={label} first={first} error={error} a11y={`${label}: ${current?.label ?? placeholder}`} onPress={() => { Keyboard.dismiss(); setOpen(true); }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
          <Txt variant="body" align="right" tone={current ? 'primary' : 'tertiary'} style={{ flexShrink: 1 }}>{current?.label ?? placeholder}</Txt>
          <Icon name="chevron-down" size={16} color={c.textTertiary} strokeWidth={2} />
        </View>
      </FieldShell>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <OptionList options={options} value={value} emptyHint={emptyHint} onPick={(v) => { haptic.select(); onChange(v); setOpen(false); }} />
      </Sheet>
    </>
  );
}

export function OptionList({ options, value, onPick, emptyHint }: { options: Option[]; value?: string; onPick: (v: string) => void; emptyHint?: string }) {
  const { c } = useTheme();
  if (!options.length) return <Txt variant="callout" tone="secondary" style={{ paddingVertical: space.lg }}>{emptyHint ?? 'Nada para escolher ainda.'}</Txt>;
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
      {options.map((o, i) => (
        <Row key={o.value} first={i === 0} title={o.label} sub={o.sub} selected={o.value === value} leading={o.categoryId ? <CategoryTile categoryId={o.categoryId} size={36} /> : o.icon ? <Tile icon={iconOr(o.icon, 'tag')} color={o.color ?? c.textSecondary} size={36} /> : undefined} onPress={() => onPick(o.value)} />
      ))}
    </View>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function monthGrid(month: string): (DateISO | null)[] {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)];
}

export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function MonthNav({ month, onChange, min, max }: { month: string; onChange: (m: string) => void; min?: string; max?: string }) {
  const { c } = useTheme();
  const arrow = (dir: -1 | 1) => {
    const target = shiftMonth(month, dir);
    const disabled = (min !== undefined && target < min) || (max !== undefined && target > max);
    return (
      <Press accessibilityLabel={dir < 0 ? 'Mês anterior' : 'Próximo mês'} disabled={disabled} feedback="select" onPress={() => onChange(target)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
        <Icon name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={22} color={c.text} />
      </Press>
    );
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {arrow(-1)}
      <Txt variant="headline" accessibilityLiveRegion="polite">{cap(formatMonth(month, 'longo'))}</Txt>
      {arrow(1)}
    </View>
  );
}

export function CalendarPicker({ value, onPick, min, max }: { value?: DateISO; onPick: (d: DateISO) => void; min?: DateISO; max?: DateISO }) {
  const { c } = useTheme();
  const today = useToday();
  const [month, setMonth] = useState((value || today).slice(0, 7));
  const cells = useMemo(() => monthGrid(month), [month]);
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.sm }}>
      <MonthNav month={month} onChange={setMonth} min={min?.slice(0, 7)} max={max?.slice(0, 7)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {WEEKDAYS.map((d, i) => (
          <View key={i} aria-hidden style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6 }}>
            <Txt variant="micro" tone="tertiary">{d}</Txt>
          </View>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={`v${i}`} style={{ width: `${100 / 7}%`, height: 44 }} />;
          const off = (min !== undefined && d < min) || (max !== undefined && d > max);
          const on = d === value;
          return (
            <View key={d} style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Press
                accessibilityLabel={`${formatDate(d, 'longa')}${d === today ? ', hoje' : ''}`}
                accessibilityState={{ selected: on }}
                disabled={off}
                feedback="select"
                onPress={() => onPick(d)}
                hitSlop={3}
                style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent', borderWidth: d === today && !on ? 1.4 : 0, borderColor: c.accent, opacity: off ? 0.3 : 1 }}>
                <Txt variant="callout" tone={on ? 'onInk' : 'primary'} tabular maxFontSizeMultiplier={1.2}>{Number(d.slice(8))}</Txt>
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function DateField({ label, value, onChange, first, min, max, error, optional }: { label: string; value: DateISO | undefined; onChange: (d: DateISO | undefined) => void; first?: boolean; min?: DateISO; max?: DateISO; error?: string; optional?: boolean }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const shown = value ? cap(formatDate(value, 'relativa')) : optional ? 'Sem data' : 'Escolher';
  return (
    <>
      <FieldShell label={label} first={first} error={error} a11y={`${label}: ${value ? formatDate(value, 'longa') : shown}`} onPress={() => { Keyboard.dismiss(); setOpen(true); }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <Txt variant="body" align="right" tone={value ? 'primary' : 'tertiary'} style={{ flexShrink: 1 }}>{shown}</Txt>
          <Icon name="calendar" size={17} color={c.textTertiary} />
        </View>
      </FieldShell>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        footer={optional && value ? <Button label="Limpar data" kind="secondary" onPress={() => { onChange(undefined); setOpen(false); }} /> : undefined}>
        <CalendarPicker value={value} min={min} max={max} onPick={(d) => { onChange(d); setOpen(false); }} />
      </Sheet>
    </>
  );
}

export function SearchField({ value, onChange, placeholder, autoFocus, onSubmit }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean; onSubmit?: () => void }) {
  const { c, isDark } = useTheme();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const { cap: _cap, lineHeight: _lh, ...body } = type.body;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, backgroundColor: c.surface, borderRadius: radius.lg, borderCurve: 'continuous', paddingLeft: space.lg, paddingRight: 6, minHeight: 48 }}>
      <Icon name="search" size={19} color={c.textSecondary} />
      <TextInput
        ref={ref}
        accessibilityLabel={placeholder}
        accessibilityRole="search"
        autoFocus={autoFocus}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={c.textTertiary}
        returnKeyType="search"
        autoCorrect={false}
        selectionColor={c.accent}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        maxFontSizeMultiplier={INPUT_CAP}
        style={{ ...body, flex: 1, minWidth: 0, color: c.text, paddingVertical: 12, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }}
      />
      {value ? (
        <Press accessibilityLabel="Limpar busca" onPress={() => { onChange(''); ref.current?.focus(); }} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="circle-x" size={18} color={c.textTertiary} />
        </Press>
      ) : null}
    </View>
  );
}
