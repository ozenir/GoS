import { useState } from 'react';
import { act, type ApiError, call, type Me, type Overview, type Paged, type Security as Sec, type Session, type State, type System, type TrailEvent } from './api.ts';
import { Chart } from './chart.tsx';
import { Codes, RoleFacts } from './entry.tsx';
import { Subscriptions } from './health.tsx';
import type { IconName } from './icons.ts';
import { ActionDialog, AppEvents, Badge, Button, Card, Dialog, Empty, Export, Facts, Field, Icon, Notice, PageHead, Pager, Problem, Search, Segmented, Select, StateBadge, Table, toast, useData, View } from './ui.tsx';
import { ago, date, detail, moment, plural, span, STATE, TRAIL, trailEvent } from './text.ts';
import { can, form, qs, type Query } from './users.tsx';

const PERIODS: [string, string][] = [['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['365', '1 ano']];
const Stat = ({ label, value, note, href, icon }: { label: string; value: number; note?: string; href?: string; icon: IconName }) => {
  const body = <><span className="stat-top"><Icon name={icon} size={16} />{label}</span><strong>{value.toLocaleString('pt-BR')}</strong>{note ? <small>{note}</small> : null}</>;
  return href ? <a className="stat" href={href}>{body}</a> : <div className="stat">{body}</div>;
};

export function Home({ query, go, me }: { query: Query; go(q: Query): void; me: Me }) {
  const period = query.dias || '30';
  const data = useData<Overview>(`visao?dias=${period}`);
  const link = (perm: string, href: string) => (can(me, perm) ? href : undefined);
  return <>
    <PageHead title="Visão geral" note="Contas, uso e acessos. A Central não alcança as finanças de ninguém."><Button icon="atualizar" aria-label="Atualizar" onClick={data.reload} busy={data.busy} /></PageHead>
    <div className="filters"><Segmented label="Período" value={period} options={PERIODS} onChange={(dias) => go({ dias })} /></div>
    <View of={data} height={420}>{(d) => {
      const days = d.serie.map((p) => p.dia);
      const states = (Object.keys(STATE) as State[]).map((s) => [s, d.situacoes[s]] as const).filter(([s, n]) => n || s === 'ativa');
      return <>
        {me.alertas.graves ? <Notice tone="bad" title={plural(me.alertas.graves, 'alerta grave em aberto', 'alertas graves em aberto')} action={<a className="btn soft" href="#/alertas">Ver alertas</a>} /> : null}
        {!me.avisos ? <Notice title="Receba os alertas por e-mail" action={<a className="btn soft" href="#/conta">Cadastrar e-mail</a>}>Assim você fica sabendo de um problema sem precisar abrir a Central.</Notice> : null}
        <div className="stats">
          <Stat icon="usuarios" label="Contas cadastradas" value={d.total} note={`Novas: ${d.novos.hoje} hoje, ${d.novos.semana} em 7 dias, ${d.novos.mes} em 30`} href={link('usuarios:ver', '#/usuarios')} />
          <Stat icon="ok" label="Ativas no período" value={d.ativos} note={`Usaram o app nos últimos ${plural(d.dias, 'dia', 'dias')}`} />
          <Stat icon="relogio" label="Sem uso no período" value={d.inativos} note="Têm conta, mas não abriram o app" />
          <Stat icon="sessoes" label="Conectadas agora" value={d.conectados} note={`${plural(d.sessoes, 'sessão aberta', 'sessões abertas')}. Pode não estar em uso.`} href={link('sessoes:ver', '#/sessoes')} />
          <Stat icon="proibido" label="Com acesso impedido" value={d.impedidos} note="Suspensas, desativadas ou bloqueadas" href={link('seguranca:ver', '#/seguranca')} />
          <Stat icon="familias" label="Famílias" value={d.familias} note={d.familiasSuspensas ? plural(d.familiasSuspensas, 'suspensa', 'suspensas') : 'Nenhuma suspensa'} href={link('familias:ver', '#/familias')} />
          <Stat icon="escudo" label="Administradores" value={d.administradores} note="Com acesso a esta Central" href={me.total ? '#/admins' : undefined} />
        </div>
        <div className="half">
          <Card title="Crescimento" note="Contas que existem hoje, pela data de cadastro"><Chart label="Contas" unit={['conta', 'contas']} kind="area" days={days} values={d.serie.map((p) => p.contas)} /></Card>
          <Card title="Uso por dia" note={d.medidoDesde && days[0] < d.medidoDesde ? `Contas que abriram o app. Medido desde ${d.medidoDesde.split('-').reverse().join('/')}.` : 'Contas que abriram o app'}><Chart label="Contas ativas" unit={['conta ativa', 'contas ativas']} kind="bars" days={days} values={d.serie.map((p) => p.ativos)} /></Card>
        </div>
        <Card title="Situação das contas"><ul className="meters">{states.map(([s, n]) => <li key={s}>{can(me, 'usuarios:ver') ? <a href={`#/usuarios?situacao=${s}`}>{STATE[s].label}</a> : <span>{STATE[s].label}</span>}<div className="meter"><i style={{ width: `${d.total ? (n / d.total) * 100 : 0}%` }} /></div><b>{n}</b></li>)}</ul></Card>
      </>;
    }}</View>
  </>;
}

export function Sessions({ query, go, me }: { query: Query; go(q: Query): void; me: Me }) {
  const list = useData<Paged & { sessoes: Session[] }>(`sessoes?${qs(query)}`);
  const [end, setEnd] = useState<{ s: Session; all: boolean } | null>(null);
  const acts = can(me, 'sessoes:agir');
  return <>
    <PageHead title="Sessões e acessos" note="Aparelhos que podem abrir o app sem pedir a senha." />
    <div className="filters"><Search label="Buscar por usuário, aparelho ou endereço" value={query.busca ?? ''} onChange={(busca) => go({ busca })} /></div>
    <View of={list}>{(d) => (d.sessoes.length ? <Card flush><Table label="Sessões abertas" rows={d.sessoes} columns={[
      { head: 'Usuário', main: true, cell: (s) => (can(me, 'usuarios:ver') ? <a href={`#/usuarios/${s.conta!.id}`}><b>{s.conta!.usuario}</b></a> : <b>{s.conta!.usuario}</b>) }, { head: 'Aparelho', cell: (s) => `${s.aparelho} (${s.tipo === 'app' ? 'app' : 'navegador'})` },
      { head: 'Endereço de rede', cell: (s) => s.ip }, { head: 'Visto', cell: (s) => ago(s.vista) }, { head: 'Entrou em', cell: (s) => moment(s.criada) },
      ...(acts ? [{ head: 'Ações', end: true, cell: (s: Session) => <div className="row"><Button onClick={() => setEnd({ s, all: false })}>Encerrar</Button><Button onClick={() => setEnd({ s, all: true })}>Todas da conta</Button></div> }] : []),
    ]} /><Pager {...d} onChange={(p) => go({ ...query, pagina: String(p) })} /></Card> : <Card><Empty icon="sessoes" title={query.busca ? 'Nenhuma sessão com esta busca' : 'Ninguém conectado agora'} /></Card>)}</View>
    {end ? <ActionDialog title={end.all ? `Desconectar ${end.s.conta!.usuario}` : 'Encerrar sessão'} text={end.all ? 'A pessoa vai precisar entrar de novo em cada aparelho.' : `${end.s.aparelho}, de ${end.s.conta!.usuario}, vai precisar entrar de novo.`} button={end.all ? 'Encerrar todas' : 'Encerrar'} done={end.all ? 'Sessões encerradas' : 'Sessão encerrada'}
      path={end.all ? 'usuario/sessoes' : 'sessao/encerrar'} body={end.all ? { id: end.s.conta!.id } : { sessao: end.s.id }} onClose={() => setEnd(null)} onDone={list.reload} /> : null}
  </>;
}

const KINDS: Record<string, string> = { suspeitos: 'Suspeitos', falhas: 'Entradas recusadas', entradas: 'Últimas entradas', senhas: 'Recuperação de senha', credenciais: 'Senhas e e-mails alterados', bloqueios: 'Bloqueios e liberações' };
export function SecurityPage({ query, go, me }: { query: Query; go(q: Query): void; me: Me }) {
  const q = { dias: query.dias || '7', tipo: query.tipo || 'suspeitos' };
  const data = useData<Sec>(`seguranca?${qs(q)}`);
  const [more, setMore] = useState<{ of: Sec; list: Sec['eventos']; rest: boolean } | null>(null);
  const user = (id: string, name: string) => (can(me, 'usuarios:ver') ? <a href={`#/usuarios/${id}`}><b>{name}</b></a> : <b>{name}</b>);
  return <>
    <PageHead title="Segurança" note="O que merece atenção nos acessos ao app." />
    <div className="filters"><Segmented label="Período" value={q.dias} options={[['1', '24 horas'], ['7', '7 dias'], ['30', '30 dias'], ['180', '180 dias']]} onChange={(dias) => go({ ...q, dias })} /></div>
    <View of={data} height={420}>{(d) => {
      const extra = more?.of === d ? more : null;
      const list = [...d.eventos, ...(extra?.list ?? [])];
      const load = async () => { const r = await call<Sec>(`seguranca?${qs({ ...q, antes: String(list.at(-1)!.id) })}`); setMore({ of: d, list: [...(extra?.list ?? []), ...r.eventos], rest: r.mais }); };
      return <>
        <div className="tabs" role="group" aria-label="Tipo de evento">{Object.entries(KINDS).map(([k, t]) => <button key={k} type="button" aria-pressed={d.tipo === k} onClick={() => go({ ...q, tipo: k })}><strong>{d.contagem[k].toLocaleString('pt-BR')}</strong>{t}</button>)}</div>
        <div className="two">
          <div><Card title={KINDS[d.tipo]}><AppEvents list={list} />{(extra ? extra.rest : d.mais) ? <Button onClick={() => void load()}>Mostrar mais</Button> : null}</Card></div>
          <div>
            <Card title="Contas com muitos erros" note="Cinco senhas erradas ou mais no período">{d.alvos.length ? <ul className="rows">{d.alvos.map((a) => <li key={a.id}><div>{user(a.id, a.usuario)}<span>{a.falhas} erros, de {plural(a.redes, 'endereço', 'endereços')} · {ago(a.ultima)}</span></div></li>)}</ul> : <Empty icon="escudo" title="Nenhuma" />}</Card>
            <Card title="Endereços com muitos erros">{d.origens.length ? <ul className="rows">{d.origens.map((o) => <li key={o.ip}><div><b>{o.ip}</b><span>{o.falhas} erros, contra {plural(o.contas, 'conta', 'contas')} · {ago(o.ultima)}</span></div></li>)}</ul> : <Empty icon="escudo" title="Nenhum" />}</Card>
            <Card title="Contas com acesso impedido">{d.bloqueadas.length ? <ul className="rows">{d.bloqueadas.map((u) => <li key={u.id}><div>{user(u.id, u.usuario)}<span>{u.motivo ?? u.familia.nome}</span></div><StateBadge state={u.situacao} /></li>)}</ul> : <Empty icon="ok" title="Nenhuma" />}</Card>
          </div>
        </div>
      </>;
    }}</View>
  </>;
}

const DateFilter = ({ label, value, onChange }: { label: string; value?: string; onChange(v: string): void }) => <label className="select"><span>{label}</span><input type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></label>;
const GROUPS: [string, string][] = [['', 'Tudo'], ['entrada', 'Entradas'], ['usuario', 'Usuários'], ['familia', 'Famílias'], ['admin', 'Administradores'], ['sessao', 'Sessões'], ['acesso', 'Acessos negados'], ['sistema', 'Sistema'], ['alerta', 'Alertas'], ['ia', 'Patrick'], ['chave', 'Chaves']];
/** O dia no relógio de quem olha: do começo dele, ou do começo do seguinte. */
const edge = (d: string | undefined, after: number) => { const [y, m, n] = (d ?? '').split('-').map(Number); return n ? String(new Date(y, m - 1, n + after).getTime()) : ''; };
export function Audit({ query, go }: { query: Query; go(q: Query): void }) {
  const sent = { ...query, de: edge(query.de, 0), ate: edge(query.ate, 1) };
  const list = useData<{ eventos: TrailEvent[]; mais: boolean }>(`auditoria?${qs(sent)}`);
  const check = useData<{ total: number; integra: boolean; quebra: number | null }>('auditoria/conferir');
  const [open, setOpen] = useState<TrailEvent | null>(null);
  const target = (e: TrailEvent) => e.nome ?? (e.alvo ? 'removido' : '');
  return <>
    <PageHead title="Auditoria" note="Tudo o que foi feito nesta Central. Ninguém apaga nem edita, nem um Super Admin."><Export path="auditoria/exportar" filters={sent} /></PageHead>
    <View of={check} height={64}>{(c) => (c.integra ? <Notice tone="good" title="Sequência íntegra">{plural(c.total, 'registro conferido', 'registros conferidos')}. Cada um é assinado junto com o anterior.</Notice>
      : <Notice tone="bad" title={`A sequência foi alterada no registro ${c.quebra}`}>Alguém mexeu direto no arquivo do banco. Compare com um backup e reveja quem usa o PC do servidor.</Notice>)}</View>
    <div className="filters"><Select label="Tipo" value={query.evento ?? ''} onChange={(evento) => go({ ...query, evento, antes: '' })} options={GROUPS} /><DateFilter label="De" value={query.de} onChange={(de) => go({ ...query, de, antes: '' })} /><DateFilter label="Até" value={query.ate} onChange={(ate) => go({ ...query, ate, antes: '' })} /><label className="check"><input type="checkbox" checked={query.falhas === '1'} onChange={(e) => go({ ...query, falhas: e.target.checked ? '1' : '', antes: '' })} />Só recusas e falhas</label></div>
    <View of={list}>{(d) => (d.eventos.length ? <Card flush><Table label="Registros de auditoria" rows={d.eventos} columns={[
      { head: 'O quê', main: true, cell: (e) => <><b>{trailEvent(e)}</b><small>{detail(e.detalhe)}</small></> }, { head: 'Quem', cell: (e) => e.quem ?? 'Servidor' }, { head: 'Sobre', cell: target }, { head: 'Resultado', cell: (e) => <Badge tone={e.ok ? 'good' : 'bad'}>{e.ok ? 'Feito' : 'Recusado'}</Badge> }, { head: 'Quando', cell: (e) => moment(e.quando) },
      { head: 'Detalhes', end: true, cell: (e) => <Button onClick={() => setOpen(e)}>Ver</Button> },
    ]} /><nav className="pager" aria-label="Páginas">{query.antes ? <Button onClick={() => go({ ...query, antes: '' })}>Voltar ao começo</Button> : null}{d.mais ? <Button onClick={() => go({ ...query, antes: String(d.eventos.at(-1)!.id) })}>Mais antigos</Button> : null}</nav></Card> : <Card><Empty icon="auditoria" title="Nenhum registro com estes filtros" /></Card>)}</View>
    {open ? <Dialog title={TRAIL[open.evento] ?? open.evento} onClose={() => setOpen(null)}><Facts items={[
      ['Resultado', open.ok ? 'Feito' : 'Recusado'], ['Quem', open.quem ?? 'Servidor'], ['Sobre', target(open) || 'Ninguém em especial'], ['Identificador', open.alvo ? <code>{open.alvo}</code> : 'Nenhum'], ['Detalhe', detail(open.detalhe) || 'Nenhum'], ['Quando', moment(open.quando)],
      ['Endereço de rede', open.ip ?? 'Este PC'], ['Aparelho', open.aparelho ?? 'Servidor'], ['Pedido', open.pedido ? <code>{open.pedido}</code> : 'Nenhum'], ['Registro', String(open.id)],
    ]} /><div className="foot"><Button onClick={() => setOpen(null)}>Fechar</Button></div></Dialog> : null}
  </>;
}

export function Settings({ me }: { me: Me }) {
  const data = useData<System>('sistema');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const backup = async () => { setBusy(true); setError(null); try { if (await act('sistema/backup')) { toast('Backup feito e conferido'); await data.reload(); } } catch (e) { setError(e as ApiError); } setBusy(false); };
  return <>
    <PageHead title="Configurações do sistema" note="Estado do servidor. Restaurar um backup e configurar o e-mail só no painel do PC." />
    <View of={data} height={420}>{(d) => <>
      {d.problema ? <Notice tone="bad" title="Atenção com o backup">{d.problema}</Notice> : null}
      <div className="half">
        <Card title="Servidor"><Facts items={[['Versão', d.versao], ['Versão do banco', String(d.banco)], ['App da família', d.endereco || 'Só neste PC'], ['Esta Central', d.central ? <>{d.central}/admin<br />Só na rede privada</> : 'Só neste PC'], ['Envio de e-mail', d.correio ? 'Ligado' : 'Desligado. Ligue no painel do PC.'], ['Chave de recuperação', <>Vale desde {date(d.chaveDesde)}<br />Para trocar: painel do PC, em Backup automático</>]]} /></Card>
        <Card title="Prazos de segurança"><Facts items={[
          ['Sessão desta Central', `Acaba com ${span(d.prazos.central.idle)} sem uso ou depois de ${span(d.prazos.central.absolute)}`], ['Confirmar com código', `A cada ${span(d.prazos.central.fresh)} para agir`], ['Sessão do app', `Até ${span(d.prazos.app.long.idle)} sem uso, com Manter conectado`],
          ['Desistir de excluir', span(d.prazos.central.regret)], ['Atividade do app guardada', span(d.prazos.guarda.audit)], ['Auditoria da Central', 'Guardada sem prazo'],
        ]} /></Card>
      </div>
      <Card title="Backups" note={`${plural(d.totalBackups, 'cópia criptografada', 'cópias criptografadas')}. ${d.segundaPasta ? 'Há uma segunda pasta.' : 'Sem segunda pasta: escolha uma no painel do PC.'}`} action={can(me, 'sistema:agir') ? <Button kind="main" busy={busy} onClick={backup}>Fazer backup</Button> : undefined}>
        <Problem of={error} />{d.backups.length ? <ul className="rows">{d.backups.map((b) => <li key={b.nome}><div><b>{b.dia.split('-').reverse().join('/')}{b.nome.includes('-antes') ? ', antes de restaurar' : b.nome.includes('-versao') ? ', antes de atualizar' : ''}</b><span>{moment(b.quando)} · {(b.bytes / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} KB</span></div></li>)}</ul> : <Empty icon="relogio" title="O primeiro backup sai logo depois de o servidor abrir" />}
      </Card>
    </>}</View>
  </>;
}

export function Account({ me, onChange, onLeave }: { me: Me; onChange(): void; onLeave(): void }) {
  const [open, setOpen] = useState<'senha' | 'codigos' | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  return <>
    <PageHead title="Minha conta" note="Seu acesso a esta Central. Não é a sua conta do app." />
    {me.codigos <= 3 ? <Notice tone="warn" title={me.codigos ? `Restam ${plural(me.codigos, 'código', 'códigos')} de recuperação` : 'Seus códigos de recuperação acabaram'}>Gere outros para não ficar sem acesso se perder o celular.</Notice> : null}
    <Card title="Acesso"><RoleFacts me={me} /><div className="menu"><Button icon="permissoes" onClick={() => setOpen('senha')}>Trocar senha</Button><Button icon="escudo" onClick={() => setOpen('codigos')}>Gerar novos códigos de recuperação</Button><Button icon="sair" onClick={onLeave}>Sair</Button></div></Card>
    <Subscriptions onChange={onChange} />
    <p className="fine">Trocou de celular? Peça a outro Super Admin para refazer o seu acesso, ou use o painel no PC do servidor.</p>
    {open === 'senha' ? <ActionDialog title="Trocar senha" button="Trocar" done="Senha trocada" path="eu/senha" onClose={() => setOpen(null)} text="Seus outros aparelhos saem da Central." fields={<><Field label="Senha atual" type="password" name="atual" required autoFocus autoComplete="current-password" /><Field label="Nova senha" type="password" name="nova" required minLength={12} autoComplete="new-password" hint="Pelo menos 12 caracteres." /></>} body={() => ({ atual: form().atual, nova: form().nova })} /> : null}
    {open === 'codigos' ? <ActionDialog<{ codigos: string[] }> title="Novos códigos de recuperação" text="Os códigos antigos deixam de valer agora." button="Gerar" path="eu/codigos" body={{}} onClose={() => setOpen(null)} onDone={(r) => { setCodes(r.codigos); onChange(); }} /> : null}
    {codes ? <Dialog title="Guarde seus códigos" onClose={() => setCodes(null)}><p>Cada um serve uma vez. Esta é a única vez que aparecem.</p><Codes list={codes} onDone={() => setCodes(null)} /></Dialog> : null}
  </>;
}
