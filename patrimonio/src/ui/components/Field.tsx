import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { passwordProblem } from '@/core';

import { elevation, font, radius, space, useTheme } from '../theme';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

interface FieldProps extends Omit<TextInputProps, 'onChange' | 'value' | 'style'> {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Problema do que foi digitado. Só aparece depois que a pessoa sai do campo pela primeira vez. */
  problem?: string | null;
  hint?: ReactNode;
  trailing?: ReactNode;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}

/** Campo com o rótulo em cima, para telas de entrada. */
export function Field({ label, value, onChange, problem, hint, trailing, inputRef, onBlur, ...rest }: FieldProps) {
  const { c, isDark } = useTheme();
  const [left, setLeft] = useState(false);
  const [focus, setFocus] = useState(false);
  const wrong = left && !!value && !!problem;
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="sub" tone="secondary" style={{ marginLeft: space.xs }}>{label}</Txt>
      <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1.5, borderColor: wrong ? c.negative : focus ? c.accent : 'transparent' }, elevation(c, isDark, 1)]}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          aria-invalid={wrong}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocus(true)}
          onBlur={(e) => { setFocus(false); setLeft(true); onBlur?.(e); }}
          placeholderTextColor={c.textTertiary}
          selectionColor={c.accent}
          cursorColor={c.accent}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          maxFontSizeMultiplier={1.5}
          {...rest}
          style={{ flex: 1, minWidth: 0, fontFamily: font.medium, fontSize: 17, color: c.text, paddingHorizontal: space.lg, minHeight: 52, ...({ outlineStyle: 'none' } as object) }}
        />
        {trailing}
      </View>
      {wrong ? <Txt variant="caption" tone="negative" accessibilityLiveRegion="polite" style={{ marginLeft: space.xs }}>{problem}</Txt> : hint}
    </View>
  );
}

/** Senha com botão de mostrar. Com `fresh`, é uma senha nova e a regra aparece enquanto se digita. */
export function SecretField({ fresh, own = [], ...rest }: Omit<FieldProps, 'trailing' | 'problem' | 'hint'> & { fresh?: boolean; own?: string[] }) {
  const { c } = useTheme();
  const [shown, setShown] = useState(false);
  const problem = fresh ? passwordProblem(rest.value, own) : null;
  const ok = !!rest.value && !problem;
  return (
    <Field
      {...rest}
      secureTextEntry={!shown}
      autoComplete={fresh ? 'new-password' : 'current-password'}
      textContentType={fresh ? 'newPassword' : 'password'}
      hint={fresh ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, marginLeft: space.xs }}>
          {ok ? <Icon name="circle-check" size={15} color={c.positive} /> : null}
          <Txt variant="caption" tone={ok ? 'positive' : 'secondary'} style={{ flex: 1 }}>{ok ? 'Boa senha' : problem}</Txt>
        </View>
      ) : null}
      trailing={(
        <Press accessibilityLabel={shown ? 'Ocultar senha' : 'Mostrar senha'} onPress={() => setShown(!shown)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={shown ? 'eye-off' : 'eye'} size={20} color={c.textSecondary} />
        </Press>
      )}
    />
  );
}
