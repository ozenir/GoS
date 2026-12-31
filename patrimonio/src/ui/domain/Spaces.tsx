import { useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { openSpace, type SpaceAccess, type SpaceRef, useAccount, useFinance } from '@/core';

import { InlineError, Tag } from '../components/Bits';
import { Group } from '../components/Card';
import { toast } from '../components/Feedback';
import { Row } from '../components/Rows';
import { haptic } from '../haptics';
import { space, useTheme } from '../theme';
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

/** Troca o modo da conta: só a pessoa, ou um espaço compartilhado. */
export function SpaceList({ title, footer, children }: { title?: string; footer?: string; children?: ReactNode }) {
  const { cat } = useTheme();
  const spaces = useSpaces();
  const open = useOpenSpace();
  const { error, attempt } = useAttempt();
  const go = (id: string | null, name: string) => attempt(async () => {
    if ((open?.id ?? null) === id) return;
    await openSpace(id);
    haptic.success();
    toast(`Conta no modo ${name}`);
  });
  return (
    <View style={{ gap: space.md }}>
      <Group title={title} footer={footer}>
        <Row first icon="lock" title="Pessoal" sub="Só você vê" selected={!open} onPress={() => go(null, 'Pessoal')} />
        {spaces.map((x) => <Row key={x.id} icon="casa-nossa" iconColor={cat(7)} title={x.name} sub={x.access === 'ver' ? 'Compartilhado, você só vê' : 'Compartilhado'} selected={open?.id === x.id} onPress={() => go(x.id, x.name)} />)}
        {children}
      </Group>
      <InlineError message={error} />
    </View>
  );
}

/** Qual modo está aberto. Nada para quem não participa de nenhum espaço: não há o que distinguir. */
export function useMode(): { name: string; icon: 'casa-nossa' | 'lock' } | null {
  const some = useSpaces().length > 0;
  const open = useOpenSpace();
  return open ? { name: open.name, icon: 'casa-nossa' } : some ? { name: 'Pessoal', icon: 'lock' } : null;
}

/** Sem o botão de adicionar, a pessoa precisa saber o porquê. */
export function ViewOnlyTag() {
  return useViewOnly() ? <Tag label="Você só vê" icon="eye" style={{ alignSelf: 'flex-start' }} /> : null;
}

/** Nas telas de dentro e nos formulários: em qual espaço isto vai ficar. */
export function SpaceTag() {
  const open = useOpenSpace();
  return open ? <Tag label={open.name} icon="casa-nossa" tone="accent" /> : null;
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
