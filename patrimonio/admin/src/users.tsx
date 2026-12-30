import { useState } from 'react';
import type { Me, Paged, Session, User, UserDetail } from './api.ts';
import { ActionDialog, AppEvents, Button, Card, Empty, Export, Facts, Field, Notice, PageHead, Pager, Search, Select, StateBadge, Table, toast, TrailEvents, useData, View } from './ui.tsx';
import { ago, date, moment, plural, ROLE, STATE } from './text.ts';

export const can = (me: Me, p: string) => me.total || me.permissoes.includes(p);
export type Query = Record<string, string>;
export const qs = (q: Query) => new URLSearchParams(Object.entries(q).filter(([, v]) => v)).toString();

export function Users({ query, go }: { query: Query; go(q: Query): void }) {
  const list = useData<Paged & { usuarios: User[] }>(`usuarios?${qs(query)}`);
  const set = (p: Query) => go({ ...query, pagina: '', ...p });
  const filtered = ['busca', 'situacao', 'uso', 'familia'].some((k) => query[k]);
  return <>
    <PageHead title="Usuários" note="Quem tem conta no app. Aqui se cuida do acesso, nunca das finanças."><Export path="usuarios/exportar" filters={query} /></PageHead>
    <div className="filters">
      <Search label="Buscar por nome, e-mail ou identificador" value={query.busca ?? ''} onChange={(busca) => set({ busca })} />
      <Select label="Situação" value={query.situacao ?? ''} onChange={(situacao) => set({ situacao })} options={[['', 'Todas'], ...Object.entries(STATE).map(([k, v]) => [k, v.label] as [string, string])]} />
      <Select label="Uso" value={query.uso ?? ''} onChange={(uso) => set({ uso })} options={[['', 'Qualquer'], ['recente', 'Nos últimos 30 dias'], ['parado', 'Parado há mais de 30 dias']]} />
      <Select label="Ordem" value={query.ordem ?? ''} onChange={(ordem) => set({ ordem })} options={[['', 'Nome'], ['recentes', 'Mais novos'], ['acesso', 'Último acesso']]} />
    </div>
    <View of={list}>{(d) => (d.usuarios.length ? <Card flush><Table label="Usuários" rows={d.usuarios} href={(u) => `#/usuarios/${u.id}`} columns={[
      { head: 'Usuário', main: true, cell: (u) => <><b>{u.usuario}</b><small>{u.email ?? 'Sem e-mail'}{u.email && !u.emailConfirmado ? ' (não confirmado)' : ''}</small></> },
      { head: 'Família', cell: (u) => u.familia.nome }, { head: 'Perfil', cell: (u) => ROLE[u.papel] }, { head: 'Situação', cell: (u) => <StateBadge state={u.situacao} /> },
      { head: 'Último acesso', cell: (u) => ago(u.vista) }, { head: 'Cadastro', cell: (u) => date(u.criada) },
    ]} /><Pager {...d} onChange={(p) => go({ ...query, pagina: String(p) })} /></Card>
      : <Card><Empty icon="usuarios" title={filtered ? 'Ninguém com estes filtros' : 'Ainda não há contas'}>{filtered ? 'Tente outro nome ou limpe os filtros.' : 'As contas aparecem aqui quando alguém usa um código de convite no app.'}</Empty>{filtered ? <Button onClick={() => go({})}>Limpar filtros</Button> : null}</Card>)}</View>
  </>;
}

export function SessionList({ list, onEnd }: { list: Session[]; onEnd?(s: Session): void }) {
  if (!list.length) return <Empty icon="sessoes" title="Nenhum aparelho conectado" />;
  return <ul className="rows">{list.map((s) => <li key={s.id}><div><b>{s.aparelho}</b><span>{s.tipo === 'app' ? 'App · ' : s.tipo === 'web' ? 'Navegador · ' : ''}{s.ip} · visto {ago(s.vista)} · desde {moment(s.criada)}</span></div>{onEnd ? <Button onClick={() => onEnd(s)}>Encerrar</Button> : null}</li>)}</ul>;
}

const Reason = () => <Field label="Motivo" name="motivo" required maxLength={200} autoFocus hint="Fica na auditoria. A pessoa não vê." autoCapitalize="sentences" />;
/** O valor que o campo de data e hora do navegador entende. */
const local = (t: number) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
export const form = () => Object.fromEntries(new FormData(document.querySelector<HTMLFormElement>('dialog[open] form')!)) as Query;

type Open = 'suspensa' | 'desativada' | 'bloqueada' | 'ativa' | 'senha' | 'sessoes' | 'papel' | 'excluir' | null;
export function UserPage({ id, me }: { id: string; me: Me }) {
  const user = useData<UserDetail>(`usuario?id=${encodeURIComponent(id)}`);
  const [open, setOpen] = useState<Open>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState('');
  const close = () => setOpen(null);
  const acts = can(me, 'usuarios:agir');
  return <View of={user} height={420}>{(u) => {
    const shared = { onClose: close, onDone: user.reload };
    const standing = (para: string, title: string, text: string, button: string, done: string, extra?: React.ReactNode) => (
      <ActionDialog {...shared} title={title} text={text} button={button} danger={para === 'bloqueada'} done={done} path="usuario/situacao" fields={<>{extra}<Reason /></>}
        body={() => { const f = form(); return { id, para, motivo: f.motivo, ...(f.ate ? { ate: new Date(f.ate).getTime() } : {}) }; }} />
    );
    return <>
      <PageHead title={u.usuario} back={{ href: '#/usuarios', label: 'Usuários' }} note={<StateBadge state={u.situacao} />}>
        {acts && u.situacao !== 'ativa' && u.situacao !== 'familia-suspensa' ? <Button kind="main" icon="aberto" onClick={() => setOpen('ativa')}>{u.situacao === 'exclusao' ? 'Desistir da exclusão' : 'Liberar conta'}</Button> : null}
      </PageHead>
      {u.situacao !== 'ativa' ? <Notice tone={STATE[u.situacao].tone} title={u.ate ? `${STATE[u.situacao].what} em ${moment(u.ate)}.${u.situacao === 'exclusao' ? ' Ainda dá para desistir.' : ''}` : STATE[u.situacao].what}>{u.motivo ? `Motivo: ${u.motivo}` : null}</Notice> : null}
      <div className="two">
        <div>
          <Card title="Conta"><Facts items={[
            ['E-mail', u.email ? `${u.email}${u.emailConfirmado ? '' : ' (não confirmado)'}` : 'Não informado'], ['Família', <a href={`#/familias/${u.familia.id}`}>{u.familia.nome}</a>], ['Perfil', `${ROLE[u.papel]}${u.responsavel ? ', responsável' : ''}`],
            ['Cadastro', moment(u.criada)], ['Último acesso', u.vista ? `${ago(u.vista)}, ${moment(u.vista)}` : 'Nunca'], ['Espaços compartilhados', u.espacos ? `Participa de ${u.espacos}` : 'Nenhum'], ['Identificador', <code>{u.id}</code>],
          ]} /></Card>
          <Card title="Aparelhos conectados" note={plural(u.sessoes.length, 'sessão aberta', 'sessões abertas')} action={can(me, 'sessoes:agir') && u.sessoes.length > 1 ? <Button onClick={() => setOpen('sessoes')}>Encerrar todas</Button> : undefined}>
            <SessionList list={u.sessoes} onEnd={can(me, 'sessoes:agir') ? setSession : undefined} />
          </Card>
          <Card title="Atividade da conta" note="Entradas, senhas e acessos. Nada sobre finanças."><AppEvents list={u.atividade} /></Card>
        </div>
        <div>
          {acts || can(me, 'usuarios:excluir') ? <Card title="Ações"><div className="menu">
            {acts ? <>
              <Button icon="permissoes" onClick={() => setOpen('senha')}>Pedir nova senha</Button>
              <Button icon="admins" onClick={() => { setRole(u.papel); setOpen('papel'); }}>Mudar função na família</Button>
              <Button icon="relogio" onClick={() => setOpen('suspensa')}>Suspender até uma data</Button>
              <Button icon="pausa" onClick={() => setOpen('desativada')}>Desativar</Button>
              <Button icon="proibido" onClick={() => setOpen('bloqueada')}>Bloquear</Button>
            </> : null}
            {can(me, 'usuarios:excluir') && u.situacao !== 'exclusao' ? <Button kind="danger" icon="lixo" onClick={() => setOpen('excluir')}>Excluir conta</Button> : null}
          </div></Card> : null}
          <Card title="Histórico na Central"><TrailEvents list={u.historico} /></Card>
        </div>
      </div>
      {open === 'suspensa' ? standing('suspensa', `Suspender ${u.usuario}`, 'A pessoa sai de todos os aparelhos e volta a entrar sozinha na data marcada. Os dados ficam guardados.', 'Suspender', 'Conta suspensa', <Field label="Volta em" type="datetime-local" name="ate" required defaultValue={local(Date.now() + 7 * 86_400_000)} min={local(Date.now() + 120_000)} />) : null}
      {open === 'desativada' ? standing('desativada', `Desativar ${u.usuario}`, 'Uma pausa sem prazo. A pessoa sai de todos os aparelhos e só entra quando a conta for liberada.', 'Desativar', 'Conta desativada') : null}
      {open === 'bloqueada' ? standing('bloqueada', `Bloquear ${u.usuario}`, 'Para casos de segurança. A pessoa sai de todos os aparelhos agora, e nem a família dela desfaz.', 'Bloquear', 'Conta bloqueada') : null}
      {open === 'ativa' ? <ActionDialog {...shared} title={`Liberar ${u.usuario}`} text="A pessoa volta a entrar no app com a senha dela." button="Liberar" done="Conta liberada" path="usuario/situacao" body={{ id, para: 'ativa' }} /> : null}
      {open === 'senha' ? <ActionDialog {...shared} title="Pedir nova senha" text={`${u.usuario} recebe por e-mail um link que vale por 30 minutos. A senha atual continua valendo até a pessoa trocar. Você não vê o link nem a senha.`} button="Enviar link" done="Link enviado" path="usuario/senha" body={{ id }} /> : null}
      {open === 'sessoes' ? <ActionDialog<{ encerradas: number }> {...shared} title={`Desconectar ${u.usuario}`} text="A pessoa vai precisar entrar de novo em cada aparelho." button="Encerrar todas" path="usuario/sessoes" body={{ id }} onDone={(r) => { toast(plural(r.encerradas, 'sessão encerrada', 'sessões encerradas')); void user.reload(); }} /> : null}
      {session ? <ActionDialog {...shared} onClose={() => setSession(null)} title="Encerrar sessão" text={`${session.aparelho} vai precisar entrar de novo.`} button="Encerrar" done="Sessão encerrada" path="sessao/encerrar" body={{ sessao: session.id }} /> : null}
      {open === 'papel' ? <ActionDialog {...shared} title="Função na família" text="Vale dentro do app, só na família dela. Não dá acesso à Central nem às finanças de outra pessoa." button="Salvar" done="Função alterada" path="usuario/papel" body={{ id, papel: role }} fields={<Select label="Função" value={role} onChange={setRole} options={Object.entries(ROLE)} />} /> : null}
      {open === 'excluir' ? <ActionDialog {...shared} danger title={`Excluir ${u.usuario}`} text="A conta para de funcionar agora. Em 7 dias, ela e todas as finanças dela são apagadas. Até lá, dá para desistir. Os backups criptografados guardam uma cópia até o descarte normal." button="Marcar para exclusão" done="Exclusão marcada" path="usuario/excluir"
        fields={<><Reason /><Field label={`Digite ${u.usuario} para confirmar`} name="confirmar" required autoComplete="off" /></>} body={() => ({ id, motivo: form().motivo, confirmar: form().confirmar.trim() })} /> : null}
    </>;
  }}</View>;
}
