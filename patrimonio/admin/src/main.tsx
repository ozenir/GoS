import { type ReactNode, StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminList, Permissions } from './admins.tsx';
import { type ApiError, call, hooks, type Me } from './api.ts';
import { Invite, Login } from './entry.tsx';
import { Families, FamilyPage } from './families.tsx';
import { Alerts, HealthPage } from './health.tsx';
import { GuardPage } from './guard.tsx';
import type { IconName } from './icons.ts';
import { Account, Audit, Home, SecurityPage, Sessions, Settings } from './pages.tsx';
import { Button, Dialog, Empty, Field, Icon, Notice, Problem, Toasts } from './ui.tsx';
import { can, qs, type Query, UserPage, Users } from './users.tsx';
import './style.css';

const MENU: { id: string; label: string; icon: IconName; need: string }[] = [
  { id: 'visao', label: 'Visão geral', icon: 'visao', need: 'visao:ver' }, { id: 'alertas', label: 'Alertas', icon: 'alertas', need: 'alertas' }, { id: 'usuarios', label: 'Usuários', icon: 'usuarios', need: 'usuarios:ver' }, { id: 'familias', label: 'Famílias', icon: 'familias', need: 'familias:ver' },
  { id: 'admins', label: 'Administradores', icon: 'admins', need: 'total' }, { id: 'permissoes', label: 'Permissões', icon: 'permissoes', need: 'total' },
  { id: 'sessoes', label: 'Sessões e acessos', icon: 'sessoes', need: 'sessoes:ver' }, { id: 'seguranca', label: 'Segurança', icon: 'seguranca', need: 'seguranca:ver' }, { id: 'patrick', label: 'Segurança do Patrick', icon: 'escudo', need: 'seguranca:ver' }, { id: 'auditoria', label: 'Auditoria', icon: 'auditoria', need: 'auditoria:ver' },
  { id: 'saude', label: 'Saúde do servidor', icon: 'saude', need: 'sistema:ver' }, { id: 'sistema', label: 'Configurações do sistema', icon: 'sistema', need: 'sistema:ver' },
];
/** Só esconde o que não serve: quem decide é o servidor, em cada pedido. */
const menuOf = (me: Me) => MENU.filter((m) => (m.need === 'total' ? me.total : m.need === 'alertas' ? can(me, 'sistema:ver') || can(me, 'seguranca:ver') : can(me, m.need)));

const read = () => { const [path, search = ''] = location.hash.replace(/^#\/?/, '').split('?'); return { path: path.split('/').map(decodeURIComponent), query: Object.fromEntries(new URLSearchParams(search)) as Query }; };
function useRoute() {
  const [r, set] = useState(read);
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

/** Código pedido de novo antes de agir. */
function Confirm({ onDone }: { onDone(ok: boolean): void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => { setBusy(true); setError(null); try { await call('confirmar', { codigo: code }); onDone(true); } catch (e) { setError(e as ApiError); setCode(''); setBusy(false); } };
  return <Dialog title="Confirme que é você" onClose={() => onDone(false)}><form onSubmit={(e) => { e.preventDefault(); void submit(); }}><p>Digite o código que o autenticador mostra agora.</p><Field label="Código do autenticador" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" inputMode="numeric" required autoFocus /><Problem of={error} /><div className="foot"><Button onClick={() => onDone(false)}>Cancelar</Button><Button type="submit" kind="main" busy={busy}>Confirmar</Button></div></form></Dialog>;
}

const WARN = 60_000;
function Panel({ me, refresh, leave }: { me: Me; refresh(): void; leave(): void }) {
  const { path, query } = useRoute();
  const menu = menuOf(me);
  const page = path[0] || menu[0]?.id || 'conta';
  const [drawer, setDrawer] = useState(false);
  const [asking, setAsking] = useState<((ok: boolean) => void) | null>(null);
  const [idle, setIdle] = useState(false);
  const last = useRef(Date.now());
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    hooks.confirm = () => new Promise((ok) => setAsking(() => (v: boolean) => { setAsking(null); ok(v); }));
    hooks.used = () => { last.current = Date.now(); setIdle(false); };
    // O relógio do servidor manda; este só avisa antes e fecha a tela na hora.
    const t = setInterval(() => { const left = Math.min(last.current + me.inatividade, me.ate) - Date.now(); if (left <= 0) hooks.ended('Sua sessão terminou por falta de uso. Entre de novo.'); else setIdle(left <= WARN); }, 1000);
    return () => clearInterval(t);
  }, [me]);
  const key = `${page}/${path[1] ?? ''}`;
  useEffect(() => { setDrawer(false); scrollTo(0, 0); document.title = `${MENU.find((m) => m.id === page)?.label ?? 'Minha conta'} · Central de Administração`; main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }, [key, page]);
  const go = useCallback((q: Query) => { const s = qs(q); history.replaceState(null, '', `#/${page}${s ? `?${s}` : ''}`); dispatchEvent(new HashChangeEvent('hashchange')); }, [page]);
  const props = { query, go, me };
  const pages: Record<string, () => ReactNode> = {
    visao: () => <Home {...props} />, alertas: () => <Alerts onChange={refresh} />, saude: () => <HealthPage {...props} />, usuarios: () => (path[1] ? <UserPage key={path[1]} id={path[1]} me={me} /> : <Users {...props} />), familias: () => (path[1] ? <FamilyPage key={path[1]} id={path[1]} me={me} /> : <Families {...props} />),
    admins: () => <AdminList me={me} />, permissoes: () => <Permissions me={me} />, sessoes: () => <Sessions {...props} />, seguranca: () => <SecurityPage {...props} />, patrick: () => <GuardPage {...props} />, auditoria: () => <Audit {...props} />, sistema: () => <Settings me={me} />,
    conta: () => <Account me={me} onChange={refresh} onLeave={leave} />,
  };
  const allowed = page === 'conta' || menu.some((m) => m.id === page);
  return (
    <div className="app">
      <a className="skip" href="#conteudo" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Ir para o conteúdo</a>
      <header className="top"><Button kind="ghost" icon="menu" aria-label="Abrir menu" aria-expanded={drawer} onClick={() => setDrawer(true)} /><b>Central de Administração</b></header>
      {drawer ? <div className="veil" onClick={() => setDrawer(false)} /> : null}
      <aside className={drawer ? 'open' : ''} onKeyDown={(e) => { if (e.key === 'Escape') setDrawer(false); }}>
        <div className="brand"><span className="mark"><Icon name="escudo" size={20} /></span><span>Central de<br />Administração</span><Button kind="ghost" className="only-small" icon="fechar" aria-label="Fechar menu" onClick={() => setDrawer(false)} /></div>
        <nav aria-label="Menu">{menu.map((m) => <a key={m.id} href={`#/${m.id}`} aria-current={page === m.id ? 'page' : undefined} onClick={() => setDrawer(false)}><Icon name={m.icon} />{m.label}{m.id === 'alertas' && me.alertas.abertos ? <span className={`count-badge ${me.alertas.graves ? 'bad' : 'warn'}`}>{me.alertas.abertos}<span className="sr"> em aberto</span></span> : null}</a>)}</nav>
        <div className="me"><a href="#/conta" aria-current={page === 'conta' ? 'page' : undefined}><Icon name="conta" size={22} /><span><b>{me.usuario}</b><small>{me.total ? 'Super Admin' : 'Administrador'}</small></span></a><Button kind="ghost" icon="sair" aria-label="Sair" onClick={leave} /></div>
      </aside>
      <main id="conteudo" ref={main} tabIndex={-1}>{allowed && pages[page] ? pages[page]() : <Empty icon="proibido" title="Esta parte não está liberada para você"><a href="#/">Voltar ao início</a></Empty>}</main>
      {idle ? <div className="idle"><Notice tone="warn" title="Sua sessão vai terminar em menos de um minuto" action={<Button kind="main" onClick={refresh}>Continuar</Button>} /></div> : null}
      {asking ? <Confirm onDone={asking} /> : null}
    </div>
  );
}

const inviteIn = () => /^#convite=([\w-]{43})$/.exec(location.hash)?.[1] ?? null;
const FIRST = inviteIn();
// O código do convite sai da barra de endereço e do histórico assim que é lido.
if (FIRST) history.replaceState(null, '', location.pathname);

function App() {
  const [me, setMe] = useState<Me | null | undefined>(FIRST ? null : undefined);
  const [invite, setInvite] = useState(FIRST);
  const [message, setMessage] = useState('');
  const load = useCallback(() => { call<Me>('eu').then(setMe).catch((e: ApiError) => { setMe((m) => m ?? null); if (e.code !== 'sessao') setMessage(e.message); }); }, []);
  useEffect(() => { let known = false; hooks.ended = (m) => { setMe((o) => { known = !!o; return null; }); if (known) setMessage(m); }; if (!FIRST) load(); }, [load]);
  useEffect(() => { const f = () => { const c = inviteIn(); if (c) { history.replaceState(null, '', location.pathname); setMe(null); setInvite(c); } }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const leave = () => { call('sair', {}).catch(() => {}).finally(() => { setMessage('Você saiu.'); setMe(null); }); };
  const enter = (m: Me) => { setMessage(''); setInvite(null); setMe(m); };
  return <>{invite ? <Invite code={invite} onEnter={enter} onLeave={() => setInvite(null)} /> : me === undefined ? <div className="boot" /> : me ? <Panel me={me} refresh={load} leave={leave} /> : <Login message={message} onEnter={enter} />}<Toasts /></>;
}
createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
