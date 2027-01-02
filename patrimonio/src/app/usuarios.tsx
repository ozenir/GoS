import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { blockPerson, disconnectPerson, invitePerson, listPeople, type Person, removePerson, type Role, setPersonRole, useAccount } from '@/core';
import { InlineError, Skeleton, Tag } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { secure } from '@/ui/components/Identity';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { afterSheet, Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { ROLE } from '@/ui/domain/accountText';
import { useAttempt } from '@/ui/domain/useAttempt';
import { day, when } from '@/ui/domain/when';
import { space } from '@/ui/theme';

const CENTRAL: Record<string, string> = { desativada: 'Desativada', suspensa: 'Suspensa', bloqueada: 'Bloqueada', exclusao: 'Em exclusão', familia: 'Suspensa' };
const ROLES: Role[] = ['usuario', 'gerente', 'administrador'];

export default function Usuarios() {
  const me = useAccount((s) => s.me);
  const [list, setList] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<Person | null>(null);
  const [open, setOpen] = useState<'pessoa' | 'funcao' | 'convite' | null>(null);
  const [code, setCode] = useState<{ codigo: string; papel: Role } | null>(null);
  const { error, attempt } = useAttempt();
  const may = (p: string) => !!me?.permissoes.includes(p);

  const load = useCallback(async () => setList(await listPeople()), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void attempt(load); }, [load]);

  /** A folha sai antes: a confirmação abre por cima da tela, não dela. */
  const act = (f: () => Promise<unknown>, done: string, ask?: { title: string; message: string; confirmLabel: string }) => {
    setOpen(null);
    afterSheet(() => attempt(async () => {
      if (ask && !(await confirm({ ...ask, destructive: true }))) return;
      if (await secure(f)) toast(done);
      await load();
    }));
  };
  const invite = (papel: Role) => {
    setOpen(null);
    afterSheet(() => attempt(async () => { const codigo = await secure(() => invitePerson(papel)); if (codigo) setCode({ codigo, papel }); }));
  };
  const p = picked;

  return (
    <Screen title="Usuários" demoNotice={false}>
      <Txt variant="body" tone="secondary">Quem tem conta em {me?.organizacao ?? 'sua organização'}. Aqui se cuida do acesso: as finanças de cada pessoa só ela vê, fora o que ela põe em um espaço compartilhado.</Txt>
      <InlineError message={error} />
      {may('usuarios:convidar') ? <Button icon="plus" label="Convidar pessoa" onPress={() => setOpen('convite')} /> : null}
      {list ? (
        <Group>
          {list.map((x, i) => (
            <Row
              key={x.id} first={i === 0} title={x.eu ? `${x.usuario} (você)` : x.usuario} sub={`${ROLE[x.papel].label} · ${x.sessoes ? `visto ${when(x.vista ?? x.criada)}` : 'sem aparelho conectado'}`}
              trailing={x.bloqueada || x.central ? <Tag label={x.central ? CENTRAL[x.central] ?? 'Suspensa' : 'Bloqueada'} tone="negative" /> : undefined} a11y={`${x.usuario}, ${ROLE[x.papel].label}${x.central ? `, ${(CENTRAL[x.central] ?? 'suspensa').toLowerCase()} pela Central` : x.bloqueada ? ', bloqueada' : ''}`}
              chevron={x.posso} onPress={x.posso ? () => { setPicked(x); setOpen('pessoa'); } : undefined}
            />
          ))}
        </Group>
      ) : error ? null : <Skeleton height={160} />}

      <Sheet visible={open === 'pessoa'} onClose={() => setOpen(null)} title={p?.usuario ?? ''}>
        {p ? (
          <View style={{ gap: space.lg }}>
            <Group footer={ROLE[p.papel].can}>
              <Row first title="Função" value={ROLE[p.papel].label} chevron={may('papeis:alterar')} onPress={may('papeis:alterar') ? () => { setOpen(null); afterSheet(() => setOpen('funcao')); } : undefined} />
              {p.central ? <Row title="Situação" sub="Definida pela Central de Administração. Só ela pode mudar." value={CENTRAL[p.central] ?? 'Suspensa'} /> : null}
              <Row title="E-mail" sub={p.email ?? 'Não informado'} />
              <Row title="Conta criada" value={day(p.criada)} />
              <Row title="Aparelhos conectados" value={String(p.sessoes)} />
            </Group>
            <Group>
              {p.bloqueada
                ? <Row first icon="lock-open" title="Desbloquear conta" onPress={() => act(() => blockPerson(p.id, false), 'Conta desbloqueada')} />
                : <Row first icon="ban" title="Bloquear conta" onPress={() => act(() => blockPerson(p.id, true), 'Conta bloqueada', { title: `Bloquear ${p.usuario}?`, message: 'A pessoa sai de todos os aparelhos e não entra até ser desbloqueada. Os dados dela ficam guardados.', confirmLabel: 'Bloquear' })} />}
              {p.sessoes ? <Row icon="unlink" title="Encerrar todas as sessões" onPress={() => act(() => disconnectPerson(p.id), 'Sessões encerradas', { title: `Desconectar ${p.usuario}?`, message: 'A pessoa vai precisar entrar de novo em cada aparelho.', confirmLabel: 'Desconectar' })} /> : null}
              {may('usuarios:excluir') ? <Row icon="trash-2" tone="negative" title="Excluir conta e dados" onPress={() => act(() => removePerson(p.id), 'Conta excluída', { title: `Excluir ${p.usuario}?`, message: 'A conta e todas as finanças dela saem do servidor. Não dá para desfazer.', confirmLabel: 'Excluir' })} /> : null}
            </Group>
          </View>
        ) : null}
      </Sheet>
      <Sheet visible={open === 'funcao'} onClose={() => setOpen(null)} title={`Função de ${p?.usuario ?? ''}`}>
        <RoleList value={p?.papel} onPick={(r) => { if (p) act(() => setPersonRole(p.id, r), 'Função alterada', r === 'administrador' ? { title: `Tornar ${p.usuario} administrador?`, message: 'A pessoa poderá excluir contas e mudar funções, inclusive a sua.', confirmLabel: 'Tornar administrador' } : undefined); }} />
      </Sheet>
      <Sheet visible={open === 'convite'} onClose={() => setOpen(null)} title="Convidar como">
        <RoleList only={may('papeis:alterar') ? ROLES : ['usuario']} onPick={invite} />
      </Sheet>
      <Sheet visible={!!code} onClose={() => { setCode(null); void attempt(load); }} title="Código de convite">
        <View style={{ gap: space.lg, alignItems: 'center' }}>
          <Txt variant="largeTitle" selectable fit tabular align="center" style={{ paddingVertical: space.lg, width: '100%' }}>{code?.codigo ?? ''}</Txt>
          <Txt variant="callout" tone="secondary" align="center">Vale por 24 horas e serve para uma conta de {code ? ROLE[code.papel].label.toLowerCase() : ''}. Na tela de entrada, a pessoa toca em Tenho um código de convite. Envie só para ela: quem tiver o código cria a conta.</Txt>
        </View>
      </Sheet>
    </Screen>
  );
}

function RoleList({ value, only = ROLES, onPick }: { value?: Role; only?: Role[]; onPick: (r: Role) => void }) {
  return <Group>{only.map((r, i) => <Row key={r} first={i === 0} title={ROLE[r].label} sub={ROLE[r].can} selected={r === value} onPress={() => { if (r !== value) onPick(r); }} />)}</Group>;
}
