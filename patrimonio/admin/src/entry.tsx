import { useEffect, useState } from 'react';
import { ApiError, call, type Me } from './api.ts';
import { Icon } from './ui.tsx';
import { Button, copy, Facts, Field, Notice, Problem } from './ui.tsx';
import { MODULES } from './text.ts';

const Shell = ({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) => (
  <main className="entry"><div className="brand"><span className="mark"><Icon name="escudo" size={22} /></span>Central de Administração</div><section className="card"><h1>{title}</h1>{text ? <p>{text}</p> : null}{children}</section></main>
);

export function Login({ message, onEnter }: { message: string; onEnter(me: Me): void }) {
  const [v, set] = useState({ usuario: '', senha: '', codigo: '' });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const on = (k: keyof typeof v) => (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value });
  const submit = async () => {
    setBusy(true); setError(null);
    try { onEnter((await call<{ eu: Me }>('entrar', v)).eu); } catch (e) { setError(e as ApiError); set((o) => ({ ...o, codigo: '' })); setBusy(false); }
  };
  return (
    <Shell title="Entrar">
      {message && !error ? <Notice title={message} /> : null}
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Usuário" value={v.usuario} onChange={on('usuario')} autoComplete="username" required autoFocus />
        <Field label="Senha" type="password" value={v.senha} onChange={on('senha')} autoComplete="current-password" required />
        <Field label="Código do autenticador" value={v.codigo} onChange={on('codigo')} autoComplete="one-time-code" inputMode="text" required hint="Sem o celular? Use um dos códigos de recuperação." />
        <Problem of={error} />
        <Button type="submit" kind="main" busy={busy}>Entrar</Button>
      </form>
    </Shell>
  );
}

interface Opened { usuario: string | null; total: boolean; permissoes: string[]; segredo: string; link: string; qr: string }
export function Invite({ code, onEnter, onLeave }: { code: string; onEnter(me: Me): void; onLeave(): void }) {
  const [invite, setInvite] = useState<Opened | null>(null);
  const [v, set] = useState({ usuario: '', senha: '', repete: '', totp: '' });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ me: Me; codes: string[] } | null>(null);
  const on = (k: keyof typeof v) => (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value });
  useEffect(() => { call<Opened>('convite', { codigo: code }).then(setInvite).catch(setError); }, [code]);
  const submit = async () => {
    if (v.senha !== v.repete) { setError(new ApiError(400, 'senha', 'As duas senhas não são iguais.', '')); return; }
    setBusy(true); setError(null);
    try { const r = await call<{ eu: Me; codigos: string[] }>('convite/aceitar', { codigo: code, usuario: v.usuario, senha: v.senha, totp: v.totp }); setDone({ me: r.eu, codes: r.codigos }); } catch (e) { setError(e as ApiError); setBusy(false); }
  };
  if (done) return <Shell title="Guarde seus códigos de recuperação" text="Eles abrem a Central se você perder o celular. Cada um serve uma vez, e esta é a única vez que aparecem."><Codes list={done.codes} onDone={() => onEnter(done.me)} /></Shell>;
  if (!invite) return error ? <Shell title="Convite sem validade" text={error.message}><Button kind="main" onClick={onLeave}>Ir para a entrada</Button></Shell> : <Shell title="Abrindo o convite"><div className="skeleton" style={{ height: 260 }} /></Shell>;
  return (
    <Shell title={invite.usuario ? `Novo acesso de ${invite.usuario}` : 'Criar seu acesso'} text={invite.total ? 'Você será Super Admin: cuida de tudo na Central, menos das finanças, que ela não alcança.' : `Você vai cuidar de: ${MODULES.filter((m) => invite.permissoes.includes(`${m.id}:ver`)).map((m) => m.label.toLowerCase()).join(', ')}.`}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {invite.usuario ? null : <Field label="Nome de usuário" value={v.usuario} onChange={on('usuario')} autoComplete="username" required hint="Só para a Central. Não é a sua conta do app." />}
        <Field label="Senha" type="password" value={v.senha} onChange={on('senha')} autoComplete="new-password" minLength={12} required hint="Pelo menos 12 caracteres. Algumas palavras sem relação funcionam bem." />
        <Field label="Repita a senha" type="password" value={v.repete} onChange={on('repete')} autoComplete="new-password" required />
        <fieldset><legend>Aplicativo autenticador</legend>
          <p>Leia o código com o Google Authenticator, o Microsoft Authenticator ou o app Senhas do iPhone. Depois digite os 6 números que ele mostrar.</p>
          <div className="qr"><img src={invite.qr} alt="Código QR para o aplicativo autenticador" width={176} height={176} /><div><a className="btn soft" href={invite.link}>Abrir neste aparelho</a><details><summary>Digitar em vez de ler</summary><output className="secret">{invite.segredo.match(/.{4}/g)!.join(' ')}</output></details></div></div>
          <Field label="Código de 6 números" value={v.totp} onChange={on('totp')} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required />
        </fieldset>
        <Problem of={error} />
        <Button type="submit" kind="main" busy={busy}>Criar acesso</Button>
      </form>
    </Shell>
  );
}
export function Codes({ list, onDone }: { list: string[]; onDone(): void }) {
  const [kept, setKept] = useState(false);
  const text = `Códigos de recuperação da Central de Administração\n\n${list.join('\n')}\n`;
  const save = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: 'codigos-da-central.txt' }); a.click(); URL.revokeObjectURL(a.href); };
  return (
    <div className="codes"><ol>{list.map((c) => <li key={c}>{c}</li>)}</ol>
      <div className="row"><Button icon="copiar" onClick={() => copy(text)}>Copiar</Button><Button icon="baixar" onClick={save}>Baixar</Button></div>
      <label className="check"><input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} />Guardei em um lugar seguro, fora deste aparelho</label>
      <Button kind="main" disabled={!kept} onClick={onDone}>Continuar</Button>
    </div>
  );
}
export const RoleFacts = ({ me }: { me: Me }) => <Facts items={[['Usuário', me.usuario], ['Perfil', me.total ? 'Super Admin' : 'Administrador'], ['Códigos de recuperação', `${me.codigos} de 10`]]} />;
