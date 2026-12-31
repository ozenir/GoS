import { useState } from 'react';
import { View } from 'react-native';

import { type Category, type CategoryKind, COLOR_SLOTS, useCategories, useFinance } from '@/core';

import { InlineError, Segmented } from '../components/Bits';
import { Button } from '../components/Button';
import { Group } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { SelectField, TextField } from '../components/Form';
import { ClassicIcon, Icon, OwnTile } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { CATEGORY_ICONS } from '../icons';
import { radius, space, useTheme } from '../theme';

/** Na ordem da paleta. */
const COLOR_NAMES = ['Roxo', 'Amarelo', 'Azul', 'Vermelho', 'Turquesa', 'Laranja', 'Rosa', 'Verde'];

interface Props {
  /** Ausente quando a pessoa ainda vai dizer se é de despesa ou de receita. */
  kind?: CategoryKind;
  editing?: Category;
  name?: string;
  /** Recebe o id da categoria salva; nada, se ela foi excluída. */
  onDone: (id?: string) => void;
  onCancel?: () => void;
}

/** Cria ou muda uma categoria da pessoa. Vai dentro de uma folha. */
export function CategoryForm({ kind, editing, name: suggested = '', onDone, onCancel }: Props) {
  const { c, cat } = useTheme();
  const add = useFinance((s) => s.addCategory);
  const update = useFinance((s) => s.updateCategory);
  const own = useFinance((s) => s.categories);
  const [name, setName] = useState(editing?.name ?? suggested);
  const [type, setType] = useState<CategoryKind>(editing?.kind ?? kind ?? 'despesa');
  const [icon, setIcon] = useState<string>(editing?.icon ?? 'tag');
  // Começa em uma cor que as outras da pessoa ainda não usam.
  const [slot, setSlot] = useState(() => editing?.colorSlot ?? Array.from({ length: COLOR_SLOTS }, (_, i) => i).sort((a, b) => own.filter((x) => x.colorSlot === a).length - own.filter((x) => x.colorSlot === b).length)[0]);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const save = () => {
    try {
      const id = editing ? (update(editing.id, { name, icon, colorSlot: slot }), editing.id) : add({ name, kind: type, icon, colorSlot: slot });
      haptic.success();
      toast(editing ? 'Categoria salva' : 'Categoria criada');
      onDone(id);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (editing && removing) return <Removal category={editing} onDone={() => onDone()} onCancel={() => setRemoving(false)} />;
  return (
    <View style={{ gap: space.xl }}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <OwnTile icon={icon} slot={slot} size={72} />
        <Txt variant="headline" tone={name.trim() ? 'primary' : 'tertiary'} numberOfLines={1}>{name.trim() || 'Sua categoria'}</Txt>
      </View>
      {kind || editing ? null : <Segmented label="Tipo" value={type} onChange={setType} options={[{ value: 'despesa', label: 'Despesa' }, { value: 'receita', label: 'Receita' }]} />}
      <Group><TextField first label="Nome" value={name} onChange={setName} maxLength={30} placeholder="Ex.: Jardim" autoFocus={!editing && !suggested} returnKeyType="done" /></Group>

      <View style={{ gap: space.sm }}>
        <Txt variant="sub" tone="secondary" style={{ marginLeft: space.lg }}>Cor</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel="Cor" style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: c.surface, borderRadius: radius.xl, paddingHorizontal: space.sm, paddingVertical: space.sm }}>
          {COLOR_NAMES.map((label, i) => (
            <Press key={label} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: slot === i }} feedback="select" onPress={() => setSlot(i)} style={{ flex: 1, maxWidth: 48, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: cat(i), alignItems: 'center', justifyContent: 'center' }}>
                {slot === i ? <Icon name="check" size={17} color="#FFFFFF" strokeWidth={3} /> : null}
              </View>
            </Press>
          ))}
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <Txt variant="sub" tone="secondary" style={{ marginLeft: space.lg }}>Desenho</Txt>
        <View accessibilityRole="radiogroup" accessibilityLabel="Desenho" style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.surface, borderRadius: radius.xl, padding: space.sm }}>
          {CATEGORY_ICONS.map((x, i) => {
            const on = x === icon;
            return (
              <View key={x} style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                <Press accessibilityRole="radio" accessibilityLabel={`Desenho ${i + 1} de ${CATEGORY_ICONS.length}`} accessibilityState={{ checked: on }} feedback="select" onPress={() => setIcon(x)} style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? cat(slot) : 'transparent' }}>
                  <ClassicIcon name={x} size={21} color={on ? '#FFFFFF' : c.textSecondary} strokeWidth={on ? 2 : 1.7} />
                </Press>
              </View>
            );
          })}
        </View>
      </View>

      <InlineError message={error} />
      <View style={{ gap: space.sm }}>
        <Button label={editing ? 'Salvar categoria' : 'Criar categoria'} disabled={!name.trim()} onPress={save} />
        {onCancel ? <Button kind="plain" label="Voltar" onPress={onCancel} /> : null}
        {editing ? <Button kind="danger" label="Excluir categoria" onPress={() => setRemoving(true)} /> : null}
      </View>
    </View>
  );
}

function Removal({ category, onDone, onCancel }: { category: Category; onDone: () => void; onCancel: () => void }) {
  const remove = useFinance((s) => s.removeCategory);
  const used = useFinance((s) => s.transactions.filter((t) => t.categoryId === category.id).length);
  const limit = useFinance((s) => s.budgets.some((b) => b.categoryId === category.id));
  const others = useCategories(category.kind).filter((x) => x.id !== category.id && x.id !== 'investimentos');
  const [to, setTo] = useState(others[others.length - 1].id);
  const [error, setError] = useState<string | null>(null);
  const run = () => {
    try {
      remove(category.id, to);
      haptic.success();
      toast('Categoria excluída');
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="body" tone="secondary">
        {used ? `${used === 1 ? '1 movimentação usa' : `${used} movimentações usam`} ${category.name}. Escolha para onde ${used === 1 ? 'ela vai' : 'elas vão'}; nada é apagado do extrato.` : `Nenhuma movimentação usa ${category.name}.`}
        {limit ? ' O limite dela no orçamento também sai.' : ''}
      </Txt>
      {used ? <Group><SelectField first label="Mover para" value={to} onChange={setTo} options={others.map((x) => ({ value: x.id, label: x.name, categoryId: x.id }))} /></Group> : null}
      <InlineError message={error} />
      <View style={{ gap: space.sm }}>
        <Button kind="danger" label={`Excluir ${category.name}`} onPress={run} />
        <Button kind="plain" label="Voltar" onPress={onCancel} />
      </View>
    </View>
  );
}
