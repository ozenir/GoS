import { useState } from 'react';
import { act, type Admin, type Admins, type ApiError, type Me } from './api.ts';
import { ActionDialog, Badge, Button, Card, Notice, Once, PageHead, Problem, toast, useData, View } from './ui.tsx';
import { ago, date, MODULES, moment, plural } from './text.ts';
import { SessionList } from './users.tsx';

/** Marcar "agir" marca "ver"; tirar "ver" tira o resto do módulo. O servidor aplica a mesma regra. */
const toggle = (list: string[], module: string, action: string, on: boolean) => {
  const s = new Set(list);
  if (on) { s.add(`${module}:${action}`); s.add(`${module}:ver`); } else if (action === 'ver') [...s].filter((p) => p.startsWith(`${module}:`)).forEach((p) => s.delete(p)); else s.delete(`${module}:${action}`);
  return [...s];
};
const ACTIONS = [['ver', 'Ver'], ['agir', 'Agir'], ['excluir', 'Excluir']] as const;
export function Matrix({ value, onChange }: { value: string[]; onChange?(v: string[]): void }) {
  return (
    <table className="matrix"><thead><tr><th scope="col">Módulo</th>{ACTIONS.map(([, t]) => <th key={t} scope="col">{t}</th>)}</tr></thead>
      <tbody>{MODULES.map((m) => <tr key={m.id}><th scope="row"><b>{m.label}</b><small>{[m.ver, m.agir, m.excluir].filter(Boolean).join('. ')}</small></th>
        {ACTIONS.map(([a, t]) => <td key={a}>{m[a] ? <label><input type="checkbox" aria-label={`${m.label}: ${t.toLowerCase()}`} checked={value.includes(`${m.id}:${a}`)} disabled={!onChange} onChange={(e) => onChange?.(toggle(value, m.id, a, e.target.checked))} /></label> : null}</td>)}</tr>)}</tbody>
    </table>
  );
}
const full = (path: string) => `${location.origin}${path}`;
const LINK = 'Entregue só a esta pessoa. Vale por 24 horas, uma vez só. Para abrir, ela precisa do Tailscale ligado na sua rede.';

export function AdminList({ me }: { me: Me }) {
  const list = useData<Admins>('admins');
  const [inviting, setInviting] = useState(false);
  const [total, setTotal] = useState(false);
  const [permissions, setPermissions] = useState<string[]>(['visao:ver', 'usuarios:ver', 'familias:ver']);
  const [link, setLink] = useState('');
  const [open, setOpen] = useState<{ what: 'bloquear' | 'liberar' | 'remover' | 'refazer' | 'sessoes'; who: Admin } | null>(null);
  const shared = { onClose: () => setOpen(null), onDone: list.reload };
  const who = open?.who;
  return <>
    <PageHead title="Administradores" note="Quem entra nesta Central. São contas à parte: ninguém do app vira administrador daqui."><Button kind="main" icon="mais" onClick={() => setInviting(true)}>Convidar</Button></PageHead>
    <View of={list}>{(d) => <>
      {d.admins.filter((a) => a.total && !a.bloqueada).length === 1 ? <Notice title="Só há um Super Admin">Se essa pessoa perder o celular e os códigos de recuperação, só o painel do PC devolve o acesso.</Notice> : null}
      {d.convites.length ? <Card title="Convites em aberto"><ul className="rows">{d.convites.map((c, i) => <li key={i}><div><b>{c.para ? `Novo acesso de ${c.para}` : c.total ? 'Super Admin' : 'Administrador'}</b><span>Vale até {moment(c.expira)}</span></div></li>)}</ul></Card> : null}
      <div className="cards">{d.admins.map((a) => (
        <Card key={a.id} title={a.id === me.id ? `${a.usuario} (você)` : a.usuario} note={`Desde ${date(a.criada)} · último acesso ${ago(a.ultima)}`} action={a.bloqueada ? <Badge tone="bad">Bloqueado</Badge> : <Badge tone={a.total ? 'good' : 'mute'}>{a.total ? 'Super Admin' : 'Administrador'}</Badge>}>
          <p>{a.total ? 'Todos os módulos.' : MODULES.filter((m) => a.permissoes.includes(`${m.id}:ver`)).map((m) => `${m.label}${a.permissoes.includes(`${m.id}:agir`) ? '' : ' (só ver)'}`).join(', ') || 'Nenhum módulo.'}</p>
          {a.sessoes.length ? <SessionList list={a.sessoes} /> : null}
          {a.id === me.id ? null : <div className="row">
            {a.total ? null : <a className="btn soft" href="#/permissoes">Permissões</a>}
            {a.sessoes.length ? <Button onClick={() => setOpen({ what: 'sessoes', who: a })}>Encerrar sessões</Button> : null}
            <Button onClick={() => setOpen({ what: 'refazer', who: a })}>Refazer acesso</Button>
            <Button onClick={() => setOpen({ what: a.bloqueada ? 'liberar' : 'bloquear', who: a })}>{a.bloqueada ? 'Liberar' : 'Bloquear'}</Button>
            <Button kind="danger" onClick={() => setOpen({ what: 'remover', who: a })}>Remover</Button>
          </div>}
        </Card>
      ))}</div>
    </>}</View>
    {inviting ? <ActionDialog<{ caminho: string }> title="Convidar administrador" text="A pessoa recebe um link para criar a senha e ligar o autenticador dela." button="Gerar link" path="admin/convidar" onClose={() => setInviting(false)} onDone={(r) => { setLink(full(r.caminho)); void list.reload(); }} body={{ total, permissoes: total ? [] : permissions }}
      fields={<><label className="check"><input type="checkbox" checked={total} onChange={(e) => setTotal(e.target.checked)} />Super Admin: todos os módulos, e também administradores e permissões</label>{total ? null : <Matrix value={permissions} onChange={setPermissions} />}</>} /> : null}
    {link ? <Once title="Link do convite" value={link} onClose={() => setLink('')}>{LINK}</Once> : null}
    {who && open.what === 'sessoes' ? <ActionDialog {...shared} title={`Encerrar sessões de ${who.usuario}`} button="Encerrar" done="Sessões encerradas" path="admin/sessoes" body={{ id: who.id }} /> : null}
    {who && open.what === 'refazer' ? <ActionDialog<{ caminho: string }> {...shared} title={`Refazer o acesso de ${who.usuario}`} text="Gera um link para a pessoa criar outra senha e ligar outro autenticador. O acesso atual vale até ela terminar." button="Gerar link" path="admin/refazer" body={{ id: who.id }} onDone={(r) => { setLink(full(r.caminho)); void list.reload(); }} /> : null}
    {who && open.what === 'bloquear' ? <ActionDialog {...shared} danger title={`Bloquear ${who.usuario}`} text="A pessoa sai da Central agora e não entra até ser liberada." button="Bloquear" done="Administrador bloqueado" path="admin/bloquear" body={{ id: who.id }} /> : null}
    {who && open.what === 'liberar' ? <ActionDialog {...shared} title={`Liberar ${who.usuario}`} text="A pessoa volta a entrar com a senha e o autenticador que já tinha." button="Liberar" done="Administrador liberado" path="admin/liberar" body={{ id: who.id }} /> : null}
    {who && open.what === 'remover' ? <ActionDialog {...shared} danger title={`Remover ${who.usuario}`} text="A pessoa perde o acesso de vez. O que ela fez continua na auditoria, com o nome dela." button="Remover" done="Administrador removido" path="admin/remover" body={{ id: who.id }} /> : null}
  </>;
}

function Editor({ admin, onSaved }: { admin: Admin; onSaved(): void }) {
  const [value, setValue] = useState(admin.permissoes);
  const [total, setTotal] = useState(admin.total);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const changed = total !== admin.total || (!total && [...value].sort().join() !== [...admin.permissoes].sort().join());
  const save = async () => {
    setBusy(true); setError(null);
    try { if (await act('admin/permissoes', { id: admin.id, total, permissoes: total ? [] : value })) { toast('Permissões salvas'); onSaved(); } } catch (e) { setError(e as ApiError); }
    setBusy(false);
  };
  return <Card title={admin.usuario} note={total ? 'Super Admin' : plural(value.length, 'permissão', 'permissões')} action={<Button kind="main" disabled={!changed} busy={busy} onClick={save}>Salvar</Button>}>
    <label className="check"><input type="checkbox" checked={total} onChange={(e) => setTotal(e.target.checked)} />Super Admin</label>{total ? null : <Matrix value={value} onChange={setValue} />}<Problem of={error} />
  </Card>;
}
export function Permissions({ me }: { me: Me }) {
  const list = useData<Admins>('admins');
  return <>
    <PageHead title="Permissões" note="O que cada perfil alcança. A conferência acontece no servidor, a cada pedido." />
    <Card title="Perfis"><dl className="profiles">
      <div><dt>Super Admin</dt><dd>Todos os módulos da Central, além de administradores e permissões. Não vê finanças: a conexão da Central com o banco recusa essa leitura.</dd></div>
      <div><dt>Administrador</dt><dd>Só os módulos marcados abaixo, com ver e agir separados.</dd></div>
      <div><dt>Administrador familiar</dt><dd>Cuida da própria família, dentro do app: convites, funções, bloqueios e atividade. Não entra na Central.</dd></div>
      <div><dt>Usuário</dt><dd>As próprias finanças, a própria conta e os espaços para os quais recebeu convite.</dd></div>
    </dl></Card>
    <View of={list}>{(d) => { const others = d.admins.filter((a) => a.id !== me.id); return others.length ? <>{others.map((a) => <Editor key={`${a.id}${a.total}${a.permissoes.join()}`} admin={a} onSaved={list.reload} />)}</> : <Notice title="Você é a única pessoa na Central">Convide alguém em Administradores para escolher as permissões aqui.</Notice>; }}</View>
  </>;
}
