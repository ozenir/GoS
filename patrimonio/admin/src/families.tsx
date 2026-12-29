import { useState } from 'react';
import type { Family, FamilyDetail, Me, Paged, User } from './api.ts';
import { ActionDialog, AppEvents, Badge, Button, Card, Empty, Facts, Field, Notice, Once, PageHead, Pager, Search, Select, StateBadge, Table, TrailEvents, useData, View } from './ui.tsx';
import { ago, date, moment, plural, ROLE } from './text.ts';
import { can, form, qs, type Query } from './users.tsx';

const Status = ({ f }: { f: Family }) => (f.suspensa ? <Badge tone="warn">Suspensa</Badge> : <Badge tone="good">Ativa</Badge>);
const CODE = 'A pessoa digita na tela de entrada do app, em Tenho um código de convite. Vale por 24 horas, uma vez só.';

export function Families({ query, go, me }: { query: Query; go(q: Query): void; me: Me }) {
  const list = useData<Paged & { familias: Family[] }>(`familias?${qs(query)}`);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const set = (p: Query) => go({ ...query, pagina: '', ...p });
  const filtered = !!(query.busca || query.situacao);
  const add = can(me, 'familias:agir') ? <Button kind="main" icon="mais" onClick={() => setCreating(true)}>Nova família</Button> : null;
  return <>
    <PageHead title="Famílias" note="Cada família é isolada das outras: ninguém enxerga pessoas nem finanças de fora.">{add}</PageHead>
    <div className="filters"><Search label="Buscar por nome, identificador ou pessoa" value={query.busca ?? ''} onChange={(busca) => set({ busca })} /><Select label="Situação" value={query.situacao ?? ''} onChange={(situacao) => set({ situacao })} options={[['', 'Todas'], ['ativa', 'Ativas'], ['suspensa', 'Suspensas']]} /></div>
    <View of={list}>{(d) => (d.familias.length ? <Card flush><Table label="Famílias" rows={d.familias} href={(f) => `#/familias/${f.id}`} columns={[
      { head: 'Família', main: true, cell: (f) => <b>{f.nome}</b> }, { head: 'Responsável', cell: (f) => f.responsavel?.usuario ?? 'Ninguém ainda' }, { head: 'Pessoas', end: true, cell: (f) => f.pessoas },
      { head: 'Situação', cell: (f) => <Status f={f} /> }, { head: 'Criada em', cell: (f) => date(f.criada) },
    ]} /><Pager {...d} onChange={(p) => go({ ...query, pagina: String(p) })} /></Card> : <Card><Empty icon="familias" title={filtered ? 'Nenhuma família com estes filtros' : 'Ainda não há famílias'} />{filtered ? <Button onClick={() => go({})}>Limpar filtros</Button> : null}</Card>)}</View>
    {creating ? <ActionDialog<{ codigo: string }> title="Nova família" text="Você recebe um código para entregar a quem vai administrá-la no app." button="Criar" path="familia/criar" fields={<Field label="Nome da família" name="nome" required maxLength={60} autoFocus autoCapitalize="words" />} body={() => ({ nome: form().nome })} onClose={() => setCreating(false)} onDone={(r) => { setCode(r.codigo); void list.reload(); }} /> : null}
    {code ? <Once title="Código de quem vai administrar" value={code} onClose={() => setCode('')}>{CODE}</Once> : null}
  </>;
}

type Open = { what: 'nome' | 'convite' | 'suspender' | 'reativar' | 'adicionar' } | { what: 'responsavel' | 'retirar'; who: User } | null;
export function FamilyPage({ id, me }: { id: string; me: Me }) {
  const family = useData<FamilyDetail>(`familia?id=${encodeURIComponent(id)}`);
  const [open, setOpen] = useState<Open>(null);
  const [code, setCode] = useState('');
  const acts = can(me, 'familias:agir');
  return <View of={family} height={420}>{(f) => {
    const shared = { onClose: () => setOpen(null), onDone: family.reload };
    return <>
      <PageHead title={f.nome} back={{ href: '#/familias', label: 'Famílias' }} note={<Status f={f} />}>{acts ? <><Button icon="mais" onClick={() => setOpen({ what: 'adicionar' })}>Adicionar pessoa</Button>{f.suspensa ? null : <Button kind="main" onClick={() => setOpen({ what: 'convite' })}>Gerar convite</Button>}</> : null}</PageHead>
      {f.suspensa ? <Notice tone="warn" title={`Suspensa desde ${moment(f.suspensa)}`}>Motivo: {f.motivo}</Notice> : null}
      <Card title="Pessoas" note={plural(f.pessoas, 'pessoa', 'pessoas')} flush>
        {f.membros.length ? <Table label="Pessoas da família" rows={f.membros} columns={[
          { head: 'Usuário', main: true, cell: (u) => <><b>{can(me, 'usuarios:ver') ? <a href={`#/usuarios/${u.id}`}>{u.usuario}</a> : u.usuario}</b>{f.responsavel?.id === u.id ? <small>Responsável principal</small> : null}</> },
          { head: 'Perfil', cell: (u) => ROLE[u.papel] }, { head: 'Situação', cell: (u) => <StateBadge state={u.situacao} /> }, { head: 'Último acesso', cell: (u) => ago(u.vista) },
          ...(acts && f.membros.length > 1 ? [{ head: 'Ações', end: true, cell: (u: User) => <div className="row">{f.responsavel?.id === u.id ? null : <Button onClick={() => setOpen({ what: 'responsavel', who: u })}>Tornar responsável</Button>}<Button onClick={() => setOpen({ what: 'retirar', who: u })}>Retirar</Button></div> }] : []),
        ]} /> : <Empty icon="usuarios" title="Ninguém ainda">Gere um convite para a primeira pessoa.</Empty>}
      </Card>
      <div className="two">
        <div><Card title="Atividade da família" note="Contas, convites e acessos. Nada sobre finanças."><AppEvents list={f.atividade} /></Card></div>
        <div>
          <Card title="Família"><Facts items={[['Responsável', f.responsavel?.usuario ?? 'Ninguém ainda'], ['Criada em', moment(f.criada)], ['Identificador', <code>{f.id}</code>]]} />
            {acts ? <div className="menu"><Button onClick={() => setOpen({ what: 'nome' })}>Mudar nome</Button>{f.suspensa ? <Button kind="main" icon="aberto" onClick={() => setOpen({ what: 'reativar' })}>Reativar família</Button> : <Button icon="pausa" onClick={() => setOpen({ what: 'suspender' })}>Suspender família</Button>}</div> : null}
          </Card>
          <Card title="Histórico na Central"><TrailEvents list={f.historico} /></Card>
        </div>
      </div>
      {open?.what === 'nome' ? <ActionDialog {...shared} title="Mudar nome" button="Salvar" done="Nome alterado" path="familia/nome" fields={<Field label="Nome da família" name="nome" required maxLength={60} defaultValue={f.nome} autoFocus autoCapitalize="words" />} body={() => ({ id, nome: form().nome })} /> : null}
      {open?.what === 'convite' ? <ActionDialog<{ codigo: string }> {...shared} title="Gerar convite" text={f.membros.some((m) => m.papel === 'administrador') ? `Cria uma conta comum em "${f.nome}".` : `A primeira pessoa será quem administra "${f.nome}".`} button="Gerar código" path="familia/convite" body={{ id }} onDone={(r) => { setCode(r.codigo); void family.reload(); }} /> : null}
      {open?.what === 'adicionar' ? <ActionDialog {...shared} title="Adicionar pessoa" text="Para quem já tem conta. Ela sai da família atual e perde os espaços compartilhados de lá, mas leva as finanças pessoais. A nova família não passa a vê-las." button="Mover para cá" done="Pessoa adicionada" path="familia/adicionar" fields={<Field label="Nome de usuário exato" name="usuario" required autoFocus autoComplete="off" />} body={() => ({ id, usuario: form().usuario })} /> : null}
      {open?.what === 'suspender' ? <ActionDialog {...shared} danger title={`Suspender ${f.nome}`} text={`${plural(f.pessoas, 'pessoa sai', 'pessoas saem')} de todos os aparelhos e ninguém entra até a família ser reativada. Os dados ficam guardados.`} button="Suspender" done="Família suspensa" path="familia/situacao" fields={<Field label="Motivo" name="motivo" required maxLength={200} autoFocus hint="Fica na auditoria. A família não vê." autoCapitalize="sentences" />} body={() => ({ id, suspensa: true, motivo: form().motivo })} /> : null}
      {open?.what === 'reativar' ? <ActionDialog {...shared} title={`Reativar ${f.nome}`} text="As pessoas voltam a entrar. Quem foi bloqueado individualmente continua bloqueado." button="Reativar" done="Família reativada" path="familia/situacao" body={{ id, suspensa: false }} /> : null}
      {open?.what === 'responsavel' ? <ActionDialog {...shared} title={`Tornar ${open.who.usuario} responsável`} text="A pessoa passa a administrar a família no app. Quem era responsável continua administrador, a menos que você mude a função." button="Transferir" done="Responsável alterado" path="familia/responsavel" body={{ id, conta: open.who.id }} /> : null}
      {open?.what === 'retirar' ? <ActionDialog {...shared} title={`Retirar ${open.who.usuario}`} text="A pessoa passa a ter uma família só dela, com as finanças pessoais intactas, e perde os espaços compartilhados desta." button="Retirar" done="Pessoa retirada" path="familia/retirar" body={{ id, conta: open.who.id }} /> : null}
      {code ? <Once title="Código de convite" value={code} onClose={() => setCode('')}>{CODE}</Once> : null}
    </>;
  }}</View>;
}
