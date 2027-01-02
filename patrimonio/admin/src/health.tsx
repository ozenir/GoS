import { useState } from 'react';
import { act, type Alert, type ApiError, type Health, type Subscription } from './api.ts';
import { Chart } from './chart.tsx';
import type { IconName } from './icons.ts';
import { ActionDialog, Button, Card, Empty, Facts, Field, Icon, Notice, PageHead, Problem, Segmented, toast, useData, View } from './ui.tsx';
import { ago, moment, plural, type Tone } from './text.ts';
import { form, type Query } from './users.tsx';

// ───────────── Alertas ─────────────

const SIGN: Record<Tone, IconName> = { good: 'ok', warn: 'alerta', bad: 'alerta', mute: 'info' };
const Sign = ({ tone, size = 20 }: { tone: Tone; size?: number }) => <span className={`sign ${tone}`}><Icon name={SIGN[tone]} size={size} /></span>;
const Item = ({ a, onSeen, busy }: { a: Alert; onSeen?(): void; busy?: boolean }) => (
  <li>
    <Sign tone={a.resolvido ? 'mute' : a.nivel === 'grave' ? 'bad' : 'warn'} />
    <div>
      <b>{a.titulo}</b><p>{a.texto}</p>
      <small>{a.nivel === 'grave' ? 'Grave' : 'Aviso'}{a.conta ? <> · conta <a href={`#/usuarios/${a.conta.id}`}>{a.conta.usuario}</a></> : null}{a.admin ? ` · administrador ${a.admin}` : ''} · {moment(a.aberto)}
        {a.resolvido ? a.pontual ? ` · visto por ${a.por ?? 'alguém'}` : ` · resolvido em ${moment(a.resolvido)}` : a.pontual ? '' : ' · fecha sozinho quando o problema acabar'}</small>
    </div>
    {onSeen ? <Button onClick={onSeen} busy={busy}>Marcar como visto</Button> : null}
  </li>
);
export function Alerts({ onChange }: { onChange(): void }) {
  const data = useData<{ abertos: Alert[]; antigos: Alert[] }>('alertas');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const seen = async (body: object) => {
    setBusy(true); setError(null);
    try { if (await act('alertas/visto', body)) { toast('Marcado como visto'); await data.reload(); onChange(); } } catch (e) { setError(e as ApiError); }
    setBusy(false);
  };
  const facts = data.data?.abertos.filter((a) => a.pontual).length ?? 0;
  return <>
    <PageHead title="Alertas" note="O que precisa da sua atenção. O servidor confere sozinho, a cada minuto.">
      {facts > 1 ? <Button icon="ok" busy={busy} onClick={() => void seen({ todos: true })}>Marcar os avisos como vistos</Button> : null}
      <Button icon="atualizar" aria-label="Atualizar" onClick={() => { void data.reload(); onChange(); }} busy={data.busy} />
    </PageHead>
    <Problem of={error} />
    <View of={data} height={320}>{(d) => <>
      <Card title="Em aberto">{d.abertos.length ? <ul className="alerts">{d.abertos.map((a) => <Item key={a.id} a={a} busy={busy} onSeen={a.pontual ? () => void seen({ id: a.id }) : undefined} />)}</ul> : <Empty icon="ok" title="Tudo certo">Nenhum problema agora.</Empty>}</Card>
      {d.antigos.length ? <Card title="Anteriores" note="Os 50 mais recentes. Ficam guardados por um ano."><ul className="alerts">{d.antigos.map((a) => <Item key={a.id} a={a} />)}</ul></Card> : null}
    </>}</View>
  </>;
}

/** Para onde vão os alertas desta pessoa. */
export function Subscriptions({ onChange }: { onChange(): void }) {
  const data = useData<Subscription>('eu/avisos');
  const [open, setOpen] = useState<'email' | 'codigo' | 'desligar' | null>(null);
  const reload = () => { void data.reload(); onChange(); };
  return <Card title="Alertas por e-mail" note="Problemas no servidor e na segurança, sem precisar abrir a Central. Você só recebe o que pode ver aqui.">
    <View of={data} height={90}>{(d) => <>
      {!d.correio ? <Notice tone="warn" title="O envio de e-mail está desligado">Ligue no painel do PC do servidor para receber os alertas.</Notice> : null}
      {d.pendente ? <Notice title="Falta confirmar" action={<Button kind="main" onClick={() => setOpen('codigo')}>Digitar código</Button>}>Enviamos um código para {d.pendente}.</Notice> : null}
      <Facts items={[['E-mail', d.email ?? 'Nenhum'], ['O que chega', !d.email ? 'Nada, por enquanto' : d.graves ? 'Só os graves' : 'Todos os alertas']]} />
      <div className="actions"><Button icon="alertas" kind={d.email || d.pendente ? 'soft' : 'main'} onClick={() => setOpen('email')} disabled={!d.correio}>{d.email ? 'Mudar' : 'Cadastrar e-mail'}</Button>{d.email ? <Button onClick={() => setOpen('desligar')}>Parar de receber</Button> : null}</div>
      {open === 'email' ? <ActionDialog title="Alertas por e-mail" button="Salvar" path="eu/avisos" onClose={() => setOpen(null)} text="Se o endereço for novo, enviamos um código para confirmar que é seu."
        body={() => { const f = form(); return { email: f.email.trim(), graves: f.graves === 'on' }; }} onDone={() => { toast('Salvo'); reload(); }}
        fields={<><Field label="E-mail" name="email" type="email" required maxLength={190} defaultValue={d.email ?? d.pendente ?? ''} autoComplete="email" /><label className="check"><input type="checkbox" name="graves" defaultChecked={d.graves} />Receber só os graves</label></>} /> : null}
      {open === 'codigo' ? <ActionDialog title="Confirmar e-mail" button="Confirmar" path="eu/avisos/confirmar" done="E-mail confirmado" onClose={() => setOpen(null)} onDone={reload} text={`O código está na mensagem enviada para ${d.pendente}. Vale por 30 minutos.`}
        body={() => ({ codigo: form().codigo })} fields={<Field label="Código" name="codigo" required autoComplete="one-time-code" placeholder="AAAA-BBBB-CCCC" autoCapitalize="characters" />} /> : null}
      {open === 'desligar' ? <ActionDialog title="Parar de receber" button="Parar" path="eu/avisos" body={{ email: '', graves: d.graves }} done="Alertas por e-mail desligados" onClose={() => setOpen(null)} onDone={reload} text="Os alertas continuam aparecendo na Central." /> : null}
    </>}</View>
  </Card>;
}

// ───────────── Saúde ─────────────

const gb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB` : `${(n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`);
const percent = (n: number, digits = 0) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;
const time = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`);
const lasted = (ms: number) => { const m = Math.round(ms / 60_000); return m < 60 ? plural(m, 'minuto', 'minutos') : m < 2880 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : plural(Math.floor(m / 1440), 'dia', 'dias'); };
const Tile = ({ icon, label, value, note }: { icon: IconName; label: string; value: string; note: string }) => <div className="stat"><span className="stat-top"><Icon name={icon} size={16} />{label}</span><strong>{value}</strong><small>{note}</small></div>;

export function HealthPage({ query, go }: { query: Query; go(q: Query): void }) {
  const days = query.dias || '1';
  const data = useData<Health>(`saude?dias=${days}`);
  return <>
    <PageHead title="Saúde do servidor" note="Medida pelo próprio servidor a cada 5 minutos."><Button icon="atualizar" aria-label="Atualizar" onClick={data.reload} busy={data.busy} /></PageHead>
    <div className="filters"><Segmented label="Período" value={days} options={[['1', '24 horas'], ['7', '7 dias'], ['30', '30 dias']]} onChange={(dias) => go({ dias })} /></div>
    <View of={data} height={420}>{(d) => {
      const u = d.ultima;
      if (!u) return <Card><Empty icon="saude" title="Ainda sem medição">A primeira sai alguns segundos depois de o servidor abrir.</Empty></Card>;
      const x = d.serie.map((p) => String(p.quando));
      const hour = (t: string) => `${String(new Date(Number(t)).getHours()).padStart(2, '0')}h`;
      const date = (t: string) => new Date(Number(t)).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const axis = { days: x, tick: d.dias === 1 ? hour : date, full: (t: string) => (d.dias === 30 ? `${date(t)}, 24 h` : `${date(t)}, a partir das ${hour(t)}`) };
      return <>
        <Card title="Verificações"><ul className="checks">{d.verificacoes.map((v) => <li key={v.nome}><Sign tone={v.estado} size={15} /><div><b>{v.nome}</b><span>{v.texto}</span></div></li>)}</ul></Card>
        <div className="stats six">
          <Tile icon="saude" label="Disponível" value={d.disponivel === null ? 'Medindo' : percent(d.disponivel, 1)} note={d.disponivel === null ? 'Precisa de uma hora de medição' : `Neste período. Aberto há ${lasted(d.agora - d.no_ar_desde)}.`} />
          <Tile icon="sistema" label="Disco livre" value={gb(u.disco)} note={`De ${gb(u.discoTotal)}. O banco ocupa ${gb(u.banco)}.`} />
          <Tile icon="visao" label="Memória em uso" value={percent(100 * (1 - u.memoria / u.memoriaTotal))} note={`Do PC inteiro. O servidor usa ${gb(u.processo)}.`} />
          <Tile icon="atualizar" label="Processador" value={u.cpu === null ? 'Medindo' : percent(u.cpu)} note={`Do PC inteiro. Medido ${ago(u.quando)}.`} />
          <Tile icon="sessoes" label="Pedidos do app" value={d.pedidos.toLocaleString('pt-BR')} note={d.erros ? plural(d.erros, 'falhou por erro do servidor', 'falharam por erro do servidor') : 'Nenhum falhou por erro do servidor'} />
          <Tile icon="relogio" label="Tempo de resposta" value={d.demora === null ? 'Sem uso' : time(d.demora)} note="No pior momento, para 95 de cada 100 pedidos" />
        </div>
        <div className="half">
          <Card title="Pedidos do app"><Chart {...axis} label="Pedidos" unit={['pedido', 'pedidos']} kind="bars" values={d.serie.map((p) => p.pedidos)} /></Card>
          <Card title="Tempo de resposta" note="O pior de cada intervalo, em milissegundos"><Chart {...axis} label="Tempo de resposta" unit={['ms', 'ms']} kind="bars" values={d.serie.map((p) => p.demora)} show={time} /></Card>
          <Card title="Memória em uso no PC" note="Média de cada intervalo"><Chart {...axis} label="Memória" unit={['%', '%']} kind="area" values={d.serie.map((p) => p.memoria)} show={percent} max={100} /></Card>
          <Card title="Uso do processador" note="Média de cada intervalo"><Chart {...axis} label="Processador" unit={['%', '%']} kind="area" values={d.serie.map((p) => p.cpu)} show={percent} max={100} /></Card>
        </div>
        <Card title="Fora do ar" note="Quando o PC foi desligado ou suspenso, ou o servidor parou. O próprio servidor só percebe depois que volta.">{d.quedas.length ? <ul className="rows">{d.quedas.map((q) => <li key={q.de}><div><b>{lasted(q.ate - q.de)}</b><span>De {moment(q.de)} a {moment(q.ate)}</span></div></li>)}</ul> : <Empty icon="ok" title="Nenhuma vez neste período" />}</Card>
      </>;
    }}</View>
  </>;
}
