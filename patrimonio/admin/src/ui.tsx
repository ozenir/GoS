import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { act, ApiError, type AppEvent, call, type State, type TrailEvent } from './api.ts';
import { artOf, type IconName } from './icons.ts';
import { appEvent, detail, moment, STATE, type Tone, trailEvent } from './text.ts';

export const Icon = ({ name, size = 18 }: { name: IconName; size?: number }) => {
  const { line, soft, solid } = artOf(name);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {soft ? <path d={soft} fillOpacity={0.2} /> : null}
      {line ? <path d={line} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {solid ? <path d={solid} /> : null}
    </svg>
  );
};

// ───────────── Dados ─────────────

/** Mantém o que estava na tela enquanto busca de novo: nada pisca nem pula. */
export function useData<T>(path: string | null) {
  const [s, set] = useState<{ path: string | null; data: T | null; error: ApiError | null; busy: boolean }>({ path: null, data: null, error: null, busy: true });
  const last = useRef(0);
  const reload = useCallback(async () => {
    if (path === null) return;
    const n = ++last.current;
    set((o) => ({ ...o, busy: true }));
    try {
      const data = await call<T>(path);
      if (n === last.current) set({ path, data, error: null, busy: false });
    } catch (e) { if (n === last.current) set((o) => ({ ...o, path, error: e as ApiError, busy: false })); }
  }, [path]);
  useEffect(() => { void reload(); return () => { last.current++; }; }, [reload]);
  return { ...s, reload };
}
export function View<T>({ of, children, height = 240 }: { of: { data: T | null; error: ApiError | null; busy: boolean; reload(): void }; children(d: T): ReactNode; height?: number }) {
  if (of.error && !of.data) return <Notice tone="bad" title="Não foi possível carregar" action={<Button onClick={of.reload} icon="atualizar">Tentar de novo</Button>}>{of.error.message}</Notice>;
  if (!of.data) return <div className="skeleton" style={{ height }} role="status" aria-label="Carregando" />;
  return <div className="view" aria-busy={of.busy}>{of.error ? <Notice tone="bad" title="Não foi possível atualizar">{of.error.message}</Notice> : null}{children(of.data)}</div>;
}

// ───────────── Peças ─────────────

type BP = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'soft' | 'danger' | 'ghost'; icon?: IconName; busy?: boolean };
export const Button = ({ kind = 'soft', icon, busy, children, className = '', ...p }: BP) => (
  <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={`btn ${kind} ${className}`}>{icon ? <Icon name={icon} /> : null}{children ? <span>{children}</span> : null}</button>
);
export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => <span className={`badge ${tone}`}><i aria-hidden="true" />{children}</span>;
export const StateBadge = ({ state }: { state: State }) => <Badge tone={STATE[state].tone}>{STATE[state].label}</Badge>;
export const Card = ({ title, note, action, children, flush }: { title?: string; note?: ReactNode; action?: ReactNode; children?: ReactNode; flush?: boolean }) => (
  <section className={`card ${flush ? 'flush' : ''}`}>
    {title ? <header><div><h2>{title}</h2>{note ? <p>{note}</p> : null}</div>{action}</header> : null}
    {children}
  </section>
);
export const Notice = ({ tone = 'mute', title, children, action }: { tone?: Tone; title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className={`notice ${tone}`} role={tone === 'bad' ? 'alert' : undefined}><Icon name={tone === 'bad' || tone === 'warn' ? 'alerta' : tone === 'good' ? 'ok' : 'info'} size={20} /><div><b>{title}</b>{children ? <p>{children}</p> : null}</div>{action}</div>
);
export const Empty = ({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) => <div className="empty"><Icon name={icon} size={26} /><b>{title}</b>{children ? <p>{children}</p> : null}</div>;
export const Facts = ({ items }: { items: [string, ReactNode][] }) => <dl className="facts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
export const PageHead = ({ title, note, back, children }: { title: string; note?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) => (
  <div className="head">
    <div>{back ? <a className="back" href={back.href}><Icon name="volta" size={16} />{back.label}</a> : null}<h1 tabIndex={-1}>{title}</h1>{note ? <p>{note}</p> : null}</div>
    {children ? <div className="actions">{children}</div> : null}
  </div>
);
export function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange(v: T): void }) {
  return <div className="segmented" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>;
}

export function Field({ label, hint, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} spellCheck={false} autoCapitalize="none" autoCorrect="off" aria-describedby={hint ? `${id}h` : undefined} {...p} />{hint ? <small id={`${id}h`}>{hint}</small> : null}</div>;
}
export function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange(v: string): void }) {
  return <label className="select"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
}
/** Espera a pessoa parar de digitar. */
export function Search({ label, value, onChange }: { label: string; value: string; onChange(v: string): void }) {
  const [text, setText] = useState(value);
  const send = useRef(onChange);
  send.current = onChange;
  useEffect(() => { if (text === value) return; const t = setTimeout(() => send.current(text), 300); return () => clearTimeout(t); }, [text, value]);
  return <label className="search"><Icon name="busca" /><input type="search" aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoCapitalize="none" autoComplete="off" /></label>;
}

export interface Column<T> { head: string; cell(r: T): ReactNode; end?: boolean; main?: boolean; hide?: boolean }
/** Tabela no computador; no celular, cada linha vira um cartão com os nomes das colunas. */
export function Table<T extends { id: string | number }>({ label, rows, columns, href }: { label: string; rows: T[]; columns: Column<T>[]; href?(r: T): string }) {
  return (
    <table className="table"><caption className="sr">{label}</caption>
      <thead><tr>{columns.map((c) => <th key={c.head} scope="col" className={c.end ? 'end' : ''}>{c.head}</th>)}</tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id} className={href ? 'link' : ''} onClick={href ? (e) => { if (!(e.target as Element).closest('a,button')) location.hash = href(r).slice(1); } : undefined}>
          {columns.map((c) => <td key={c.head} data-label={c.head} className={`${c.end ? 'end' : ''} ${c.main ? 'main' : ''}`}>{c.main && href ? <a href={href(r)}>{c.cell(r)}</a> : c.cell(r)}</td>)}
        </tr>
      ))}</tbody>
    </table>
  );
}
export function Pager({ total, pagina, porPagina, onChange }: { total: number; pagina: number; porPagina: number; onChange(p: number): void }) {
  const last = Math.max(1, Math.ceil(total / porPagina));
  if (last === 1) return <p className="count">{total === 1 ? '1 resultado' : `${total.toLocaleString('pt-BR')} resultados`}</p>;
  return <nav className="pager" aria-label="Páginas"><Button icon="volta" aria-label="Página anterior" disabled={pagina <= 1} onClick={() => onChange(pagina - 1)} /><span>Página {pagina} de {last}, {total.toLocaleString('pt-BR')} no total</span><Button icon="vai" aria-label="Próxima página" disabled={pagina >= last} onClick={() => onChange(pagina + 1)} /></nav>;
}

const Line = ({ bad, title, sub, side }: { bad: boolean; title: string; sub: ReactNode; side: string }) => <li className={bad ? 'bad' : ''}><i aria-hidden="true" /><div><b>{title}</b><span>{sub}</span></div><time>{side}</time></li>;
const joined = (...x: (string | null | undefined | false)[]) => x.filter(Boolean).join(' · ');
export const AppEvents = ({ list }: { list: AppEvent[] }) => (list.length ? <ul className="events">{list.map((e) => (
  <Line key={e.id} bad={!e.ok} title={appEvent(e)} side={moment(e.quando)} sub={<>{e.quem?.id ? <a href={`#/usuarios/${e.quem.id}`}>{e.quem.usuario}</a> : e.quem?.usuario}{e.alvo ? <> {e.quem ? 'sobre ' : ''}{e.alvo.id ? <a href={`#/usuarios/${e.alvo.id}`}>{e.alvo.usuario}</a> : e.alvo.usuario}</> : null}{joined((e.quem || e.alvo) && ' ', detail(e.detalhe), e.aparelho, e.ip)}</>} />
))}</ul> : <Empty icon="relogio" title="Nada por aqui neste período" />);
export const TrailEvents = ({ list }: { list: TrailEvent[] }) => (list.length ? <ul className="events">{list.map((e) => (
  <Line key={e.id} bad={!e.ok} title={trailEvent(e)} side={moment(e.quando)} sub={joined(e.quem ?? 'Servidor', detail(e.detalhe))} />
))}</ul> : <Empty icon="auditoria" title="A Central ainda não mudou nada aqui" />);

/** Baixa a planilha do que está filtrado na tela. O servidor pede um código recente e registra quem baixou. */
export function Export({ path, filters }: { path: string; filters: Record<string, string> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try {
      const r = await act<{ nome: string; conteudo: string; linhas: number; cortado: boolean }>(path, filters);
      if (r) {
        const url = URL.createObjectURL(new Blob([r.conteudo], { type: 'text/csv;charset=utf-8' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: r.nome });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        toast(r.cortado ? `Só as primeiras ${r.linhas.toLocaleString('pt-BR')} linhas. Filtre para baixar o resto.` : r.linhas === 1 ? '1 linha exportada' : `${r.linhas.toLocaleString('pt-BR')} linhas exportadas`);
      }
    } catch (e) { setError(e as ApiError); }
    setBusy(false);
  };
  return <><Button icon="baixar" busy={busy} onClick={run}>Exportar planilha</Button><Problem of={error} /></>;
}

// ───────────── Janelas e avisos ─────────────

/** <dialog> do navegador: prende o foco, fecha no Esc e devolve o foco a quem abriu. */
export function Dialog({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const d = ref.current; d?.showModal(); d?.querySelector<HTMLElement>('form input:not([type=checkbox], [type=datetime-local])')?.focus(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet"><header><h2 id={id}>{title}</h2><Button kind="ghost" icon="fechar" aria-label="Fechar" onClick={onClose} /></header>{children}</div>
    </dialog>
  );
}
let push: (m: string) => void = () => {};
export const toast = (m: string) => push(m);
export function Toasts() {
  const [m, set] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => { let n = 0; push = (text) => set({ text, n: ++n }); }, []);
  useEffect(() => { if (!m) return; const t = setTimeout(() => set(null), 4000); return () => clearTimeout(t); }, [m]);
  return <div className="toasts" role="status">{m ? <div key={m.n}><Icon name="ok" />{m.text}</div> : null}</div>;
}
/** Uma ação com formulário. `run` devolve o caminho e o corpo; o erro aparece na própria janela. */
export function ActionDialog<R = object>({ title, text, button, danger, fields, body, path, done, onDone, onClose }: {
  title: string; text?: ReactNode; button: string; danger?: boolean; fields?: ReactNode; path: string; body: object | (() => object); done?: string; onDone?(r: R): void; onClose(): void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const r = await act<R>(path, typeof body === 'function' ? body() : body);
      if (r === null) { setBusy(false); return; }
      if (done) toast(done);
      onClose();
      onDone?.(r);
    } catch (e) { setError(e as ApiError); setBusy(false); }
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {text ? <p>{text}</p> : null}{fields}
        <Problem of={error} />
        <div className="foot"><Button onClick={onClose}>Cancelar</Button><Button type="submit" kind={danger ? 'danger' : 'main'} busy={busy}>{button}</Button></div>
      </form>
    </Dialog>
  );
}
export const Problem = ({ of }: { of: ApiError | null }) => (of ? <p className="problem" role="alert"><Icon name="alerta" />{of.message}{of.status >= 500 && of.request ? ` Pedido ${of.request}.` : ''}</p> : null);

export async function copy(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text });
    (document.querySelector('dialog[open]') ?? document.body).append(t);
    t.select(); document.execCommand('copy'); t.remove();
  }
  toast('Copiado');
}
/** Algo que só aparece uma vez. */
export const Once = ({ title, value, children, onClose }: { title: string; value: string; children: ReactNode; onClose(): void }) => (
  <Dialog title={title} onClose={onClose}><p>{children}</p><output className="once">{value}</output><div className="foot"><Button onClick={onClose}>Fechar</Button><Button kind="main" icon="copiar" onClick={() => copy(value)}>Copiar</Button></div></Dialog>
);
