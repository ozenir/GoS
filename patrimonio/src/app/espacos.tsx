import { useCallback, useEffect, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { Spot } from '@/ui/tour/Spot';

import { createSpace, deleteSpace, inviteToSpace, joinSpace, leaveSpace, listSpaces, removeFromSpace, renameSpace, setSpaceAccess, type SpaceAccess, type SpaceMember, type SpaceWithPeople, useFinance } from '@/core';
import { InlineError, Notice, Skeleton } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { Field } from '@/ui/components/Field';
import { secure } from '@/ui/components/Identity';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { afterSheet, Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { capitalize } from '@/ui/domain/format';
import { ACCESS, SpaceList, useSpaces } from '@/ui/domain/Spaces';
import { useAttempt } from '@/ui/domain/useAttempt';
import { space } from '@/ui/theme';

type Open = 'criar' | 'entrar' | 'nome' | 'convite' | 'pessoa' | null;
const NAME: Record<'criar' | 'entrar' | 'nome', { title: string; label: string; save: string }> = {
  criar: { title: 'Novo espaço', label: 'Nome', save: 'Criar espaço' },
  entrar: { title: 'Entrar com um código', label: 'Código', save: 'Entrar' },
  nome: { title: 'Mudar o nome', label: 'Nome', save: 'Salvar' },
};
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && !!navigator.share);

export default function Espacos() {
  const [list, setList] = useState<SpaceWithPeople[] | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [at, setAt] = useState<SpaceWithPeople | null>(null);
  const [person, setPerson] = useState<SpaceMember | null>(null);
  const [text, setText] = useState('');
  const [invite, setInvite] = useState<{ codigo: string; contaNova: boolean; nome: string } | null>(null);
  const { busy, error, attempt, setError } = useAttempt();
  const url = useFinance((s) => s.link?.url ?? '');
  const some = useSpaces().length > 0;

  const load = useCallback(async () => setList(await listSpaces()), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void attempt(load); }, [load]);

  const show = (o: Open, s: SpaceWithPeople | null = null, value = '') => { setError(null); setAt(s); setText(value); setOpen(o); };
  const form = open === 'criar' || open === 'entrar' || open === 'nome' ? open : null;
  const [lastForm, setLastForm] = useState<'criar' | 'entrar' | 'nome'>('criar');
  if (form && form !== lastForm) setLastForm(form);
  const f = NAME[lastForm];

  const submit = () => attempt(async () => {
    const value = text.trim();
    if (!value) return;
    if (form === 'nome') await renameSpace(at!.id, value);
    else {
      const e = form === 'criar' ? await createSpace(value) : await joinSpace(value);
      toast(form === 'criar' ? 'Espaço criado' : `Você entrou em ${e.nome}`);
    }
    setOpen(null);
    await load();
  });
  /** A folha sai antes: a confirmação abre por cima da tela, não dela. */
  const act = (run: () => Promise<unknown>, done: string, ask?: { title: string; message: string; confirmLabel: string }) => {
    setOpen(null);
    afterSheet(() => attempt(async () => {
      if (ask && !(await confirm({ ...ask, destructive: true }))) return;
      if (await secure(async () => { await run(); return true; })) toast(done);
      await load();
    }));
  };
  const askInvite = (acesso: SpaceAccess) => {
    const s = at!;
    setOpen(null);
    afterSheet(() => attempt(async () => { const r = await secure(() => inviteToSpace(s.id, acesso)); if (r) setInvite({ ...r, nome: s.nome }); }));
  };
  const how = invite?.contaNova
    ? 'Quem ainda não tem conta toca em Tenho um código de convite na tela de entrada. Quem já tem vai em Configurações, Espaços compartilhados, Entrar com um código.'
    : 'Serve para quem já tem conta: Configurações, Espaços compartilhados, Entrar com um código. Para alguém sem conta, peça a quem administra o servidor que crie o convite.';

  return (
    <Screen title="Espaços compartilhados" demoNotice={false}>
      <Txt variant="body" tone="secondary">Em um espaço, vocês veem as mesmas contas e movimentações. O que está no Pessoal continua só com você.</Txt>
      <InlineError message={open ? null : error} />
      {some ? <Spot id="espacos.como"><SpaceList /></Spot> : null}
      {list?.map((s) => {
        const mine = s.acesso === 'dono';
        const owners = s.pessoas.filter((p) => p.acesso === 'dono').length;
        return (
          <Group key={s.id} title={s.nome}>
            {s.pessoas.map((p, i) => (
              <Row
                key={p.id} first={i === 0} title={p.eu ? `${capitalize(p.usuario)} (você)` : capitalize(p.usuario)} sub={ACCESS[p.acesso].label}
                chevron={mine && !p.eu} onPress={mine && !p.eu ? () => { setPerson(p); show('pessoa', s); } : undefined}
              />
            ))}
            {mine ? <Row icon="plus" title="Convidar pessoa" onPress={() => show('convite', s)} /> : null}
            {mine ? <Row icon="pencil" title="Mudar o nome" onPress={() => show('nome', s, s.nome)} /> : null}
            {s.pessoas.length > 1 && !(mine && owners === 1) ? <Row icon="log-out" title="Sair deste espaço" onPress={() => act(() => leaveSpace(s.id), `Você saiu de ${s.nome}`, { title: `Sair de ${s.nome}?`, message: 'Você deixa de ver o que está nele. O que você registrou continua lá para as outras pessoas.', confirmLabel: 'Sair' })} /> : null}
            {mine ? <Row icon="trash-2" tone="negative" title="Excluir para todos" onPress={() => act(() => deleteSpace(s.id), 'Espaço excluído', { title: `Excluir ${s.nome} para todos?`, message: 'As contas e movimentações deste espaço somem para todas as pessoas. O Pessoal de cada uma não muda. Não dá para desfazer.', confirmLabel: 'Excluir' })} /> : null}
          </Group>
        );
      })}
      {!list && !error ? <Skeleton height={160} /> : null}
      {list && !list.length ? (
        <Spot id="espacos.como">
        <Card style={{ gap: space.md }}>
          <Txt variant="headline">Comece pela casa</Txt>
          <Txt variant="callout" tone="secondary">Crie um espaço, cadastre nele a conta que paga as despesas de todos e convide quem mora com você. Cada pessoa entra com a própria conta, e o app mostra quem registrou o quê.</Txt>
          <Button icon="casa-nossa" label="Criar espaço" onPress={() => show('criar', null, 'Casa')} />
          <Button kind="plain" label="Entrar com um código" onPress={() => show('entrar')} />
        </Card>
        </Spot>
      ) : list ? (
        <Group>
          <Row first icon="plus" title="Criar outro espaço" onPress={() => show('criar')} />
          <Row icon="key-round" title="Entrar com um código" onPress={() => show('entrar')} />
        </Group>
      ) : null}

      <Sheet visible={!!form} onClose={() => setOpen(null)} title={f.title}>
        <View style={{ gap: space.lg }}>
          <Field label={f.label} value={text} onChange={setText} autoComplete="off" placeholder={lastForm === 'entrar' ? 'ABCD-1234-EFGH' : 'Casa'} autoCapitalize={lastForm === 'entrar' ? 'characters' : 'sentences'} maxLength={lastForm === 'entrar' ? 20 : 30} returnKeyType="go" onSubmitEditing={submit} />
          <InlineError message={error} />
          <Button label={f.save} busy={busy} disabled={!text.trim()} onPress={submit} />
        </View>
      </Sheet>
      <Sheet visible={open === 'convite'} onClose={() => setOpen(null)} title="O que a pessoa pode fazer?">
        <Group>{(['editar', 'ver'] as const).map((a, i) => <Row key={a} first={i === 0} title={ACCESS[a].label} sub={ACCESS[a].can} chevron onPress={() => askInvite(a)} />)}</Group>
      </Sheet>
      <Sheet visible={open === 'pessoa'} onClose={() => setOpen(null)} title={capitalize(person?.usuario ?? '')}>
        {person && at ? (
          <View style={{ gap: space.lg }}>
            <Group>
              {(['dono', 'editar', 'ver'] as const).map((a, i) => (
                <Row key={a} first={i === 0} title={ACCESS[a].label} sub={ACCESS[a].can} selected={person.acesso === a} onPress={() => { if (a !== person.acesso) act(() => setSpaceAccess(at.id, person.id, a), 'Acesso alterado', a === 'dono' ? { title: `Tornar ${capitalize(person.usuario)} responsável?`, message: 'A pessoa poderá convidar, retirar pessoas, inclusive você, e excluir o espaço.', confirmLabel: 'Tornar responsável' } : undefined); }} />
              ))}
            </Group>
            <Group>
              <Row first icon="unlink" tone="negative" title="Retirar do espaço" onPress={() => act(() => removeFromSpace(at.id, person.id), 'Pessoa retirada', { title: `Retirar ${capitalize(person.usuario)} de ${at.nome}?`, message: 'A pessoa deixa de ver o espaço, e a cópia sai dos aparelhos dela na próxima conexão. O que ela registrou continua aqui.', confirmLabel: 'Retirar' })} />
            </Group>
          </View>
        ) : null}
      </Sheet>
      <Sheet visible={!!invite} onClose={() => { setInvite(null); void attempt(load); }} title="Código de convite">
        <View style={{ gap: space.lg }}>
          <Txt variant="largeTitle" selectable fit tabular align="center" style={{ paddingVertical: space.md, width: '100%' }}>{invite?.codigo ?? ''}</Txt>
          <Txt variant="callout" tone="secondary">Vale por 24 horas, para uma pessoa. {how}</Txt>
          <Notice icon="lock">Envie só para ela: quem tiver o código entra em {invite?.nome}.</Notice>
          {canShare && invite ? <Button icon="send" label="Enviar convite" onPress={() => { Share.share({ message: `Convite para ${invite.nome} no app Patrimônio.\nCódigo: ${invite.codigo}\nAbra ${url}\n${how}` }).catch(() => {}); }} /> : null}
        </View>
      </Sheet>
    </Screen>
  );
}
