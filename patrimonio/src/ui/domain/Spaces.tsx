import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { openSpace, type SpaceAccess, type SpaceRef, useAccount, useFinance } from '@/core';

import { InlineError, Tag } from '../components/Bits';
import { Group } from '../components/Card';
import { toast } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Row } from '../components/Rows';
import { afterSheet, Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { font, radius, space, useTheme } from '../theme';
import { capitalize } from './format';
import { useAttempt } from './useAttempt';

export const ACCESS: Record<SpaceAccess, { label: string; can: string }> = {
  dono: { label: 'Responsável', can: 'Registra, convida pessoas e cuida do acesso delas.' },
  editar: { label: 'Vê e lança', can: 'Vê tudo o que está no espaço e também registra, corrige e exclui.' },
  ver: { label: 'Só vê', can: 'Vê tudo o que está no espaço, sem mudar nada.' },
};

/** Os espaços compartilhados desta pessoa. Sem conexão, os que já estão neste aparelho. */
export function useSpaces(): SpaceRef[] {
  const known = useAccount((s) => s.me?.espacos);
  const link = useFinance((s) => s.link);
  const shelf = useFinance((s) => s.shelf);
  return useMemo(() => known?.map((e) => ({ id: e.id, name: e.nome, access: e.acesso }))
    ?? [link, ...shelf.map((x) => x.link)].flatMap((l) => (l?.space ? [l.space] : [])).sort((a, b) => a.name.localeCompare(b.name)), [known, link, shelf]);
}
export const useOpenSpace = () => useFinance((s) => s.link?.space);
export const useViewOnly = () => useFinance((s) => s.link?.space?.access === 'ver');

/** Quem registrou, com o nome que se lê na tela. Fora de um espaço compartilhado, nada. */
export const useAuthor = (transactionId: string): string | undefined => useFinance((s) => {
  if (!s.link?.space) return undefined;
  const by = s.link.by?.[`transactions/${transactionId}`];
  return !by || by === s.link.user ? 'Você' : capitalize(by);
});

export function SpaceList({ onDone }: { onDone?: () => void }) {
  const spaces = useSpaces();
  const open = useOpenSpace();
  const { error, attempt } = useAttempt();
  const go = (id: string | null) => attempt(async () => { await openSpace(id); onDone?.(); });
  return (
    <View style={{ gap: space.md }}>
      <Group>
        <Row first icon="lock" title="Pessoal" sub="Só você vê" selected={!open} onPress={() => go(null)} />
        {spaces.map((x) => <Row key={x.id} icon="house" title={x.name} sub={x.access === 'ver' ? 'Compartilhado, você só vê' : 'Compartilhado'} selected={open?.id === x.id} onPress={() => go(x.id)} />)}
      </Group>
      <InlineError message={error} />
    </View>
  );
}

/** Onde a pessoa está e o caminho para trocar. Só aparece para quem participa de algum espaço. */
export function SpaceSwitch() {
  const { c } = useTheme();
  const some = useSpaces().length > 0;
  const open = useOpenSpace();
  const [picking, setPicking] = useState(false);
  if (!some && !open) return null;
  const name = open?.name ?? 'Pessoal';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Press
        accessibilityLabel={`Espaço aberto: ${name}. Trocar`} feedback="select" onPress={() => setPicking(true)} hitSlop={{ top: 4, bottom: 4 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 38, paddingLeft: 12, paddingRight: 10, borderRadius: radius.pill, backgroundColor: open ? c.accentSoft : c.surface }}>
        <Icon name={open ? 'house' : 'lock'} size={15} color={open ? c.accent : c.textSecondary} strokeWidth={2} />
        <Txt variant="sub" color={open ? c.accent : c.text} numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontFamily: font.semibold }}>{name}</Txt>
        <Icon name="chevron-down" size={15} color={open ? c.accent : c.textSecondary} strokeWidth={2} />
      </Press>
      {open?.access === 'ver' ? <Tag label="Você só vê" icon="eye" style={{ alignSelf: 'center' }} /> : null}
      <Sheet visible={picking} onClose={() => setPicking(false)} title="Abrir espaço">
        <View style={{ gap: space.lg }}>
          <SpaceList onDone={() => setPicking(false)} />
          <Group><Row first icon="users" title="Pessoas e convites" chevron onPress={() => { setPicking(false); afterSheet(() => router.push('/espacos')); }} /></Group>
        </View>
      </Sheet>
    </View>
  );
}

/** Nas telas de dentro e nos formulários: em qual espaço isto vai ficar. */
export function SpaceTag() {
  const open = useOpenSpace();
  return open ? <Tag label={open.name} icon="house" tone="accent" /> : null;
}

/** Avisa quem perdeu o acesso a um espaço e sai das telas que mostravam algo dele. */
export function SpaceWatch() {
  const lost = useAccount((s) => s.lost);
  useEffect(() => {
    if (!lost) return;
    useAccount.setState({ lost: null });
    if (router.canDismiss()) router.dismissAll();
    toast(`Você não participa mais de ${lost}`);
  }, [lost]);
  return null;
}
