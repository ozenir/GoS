import { useState } from 'react';
import { call, type Guard, type GuardEvent, type Me } from './api.ts';
import { Chart } from './chart.tsx';
import type { IconName } from './icons.ts';
import { ATTACK, ago, DID, LAYER, moment, plural, RISK, RULE } from './text.ts';
import { ActionDialog, Badge, Button, Card, Dialog, Empty, Facts, Field, Icon, Notice, PageHead, Segmented, Select, Table, useData, View } from './ui.tsx';
import { can, form, qs, type Query } from './users.tsx';

/** Segurança do Patrick: o que tentaram com a IA, o que o servidor fez, e os limites. O texto das perguntas não é guardado. */
const ENGINE: Record<string, string> = { ausente: 'não instalada', desligada: 'desligada no painel do PC', dormindo: 'pronta, em repouso', acordando: 'abrindo', pronta: 'aberta agora', falhou: 'com problema para abrir' };
const Tile = ({ icon, label, value, note }: { icon: IconName; label: string; value: number; note: string }) => <div className="stat"><span className="stat-top"><Icon name={icon} size={16} />{label}</span><strong>{value.toLocaleString('pt-BR')}</strong><small>{note}</small></div>;
const Person = ({ of, me }: { of: GuardEvent['conta']; me: Me }) => (!of ? <>Sem conta</> : of.usuario === null ? <>Conta apagada</> : can(me, 'usuarios:ver') ? <a href={`#/usuarios/${of.id}`}>{of.usuario}</a> : <>{of.usuario}</>);

function Adjust({ d, onDone, onClose }: { d: Guard; onDone(): void; onClose(): void }) {
  const a = d.ajustes;
  const n = (name: keyof Guard['limites'] & keyof typeof a, label: string, hint?: string) => <Field label={label} name={name} type="number" inputMode="numeric" required min={d.limites[name][0]} max={d.limites[name][1]} defaultValue={String(a[name])} hint={hint ?? `De ${d.limites[name][0]} a ${d.limites[name][1]}`} />;
  const [alerts, setAlerts] = useState<string>(a.alertas);
  return <ActionDialog title="Ajustar a proteção" button="Salvar" path="ia/ajustes" done="Proteção ajustada" onClose={onClose} onDone={onDone}
    text="A conferência das respostas e o isolamento da IA ficam sempre ligados."
    body={() => { const f = form(); return { deteccao: f.deteccao === 'on', contencao: f.contencao === 'on', iscas: f.iscas === 'on', alertas: alerts, ...Object.fromEntries(Object.keys(d.limites).map((k) => [k, Number(f[k])])) }; }}
    fields={<>
      <label className="check"><input type="checkbox" name="deteccao" defaultChecked={a.deteccao} />Recusar pedidos indevidos e somar o risco</label>
      <label className="check"><input type="checkbox" name="contencao" defaultChecked={a.contencao} />Diminuir a cota e pausar a IA sozinho</label>
      <label className="check"><input type="checkbox" name="iscas" defaultChecked={a.iscas} />Vigiar endereços falsos</label>
      <div className="pair">{n('perguntas', 'Perguntas por hora')}{n('reduzida', 'Em conta suspeita')}{n('suspeito', 'Pontos: suspeito')}{n('alto', 'Pontos: alto risco')}{n('pausa', 'Pausa, em minutos')}{n('guarda', 'Guardar por, em dias')}</div>
      <Select label="Alertas" value={alerts} onChange={setAlerts} options={[['graves', 'Só o que é importante'], ['todos', 'Também contas suspeitas']]} />
    </>} />;
}

export function GuardPage({ query, go, me }: { query: Query; go(q: Query): void; me: Me }) {
  const q = { dias: query.dias || '7', tipo: query.tipo || '' };
  const data = useData<Guard>(`ia?${qs(q)}`);
  const [more, setMore] = useState<{ of: Guard; list: GuardEvent[]; rest: boolean } | null>(null);
  const [open, setOpen] = useState<GuardEvent | null>(null);
  const [adjust, setAdjust] = useState(false);
  const [free, setFree] = useState<Guard['contas'][number] | null>(null);
  const acts = can(me, 'seguranca:agir');
  return <>
    <PageHead title="Segurança do Patrick" note="Tentativas de enganar a IA e o que o servidor fez. O que as pessoas escrevem não é guardado.">
      {acts && data.data ? <Button icon="sistema" onClick={() => setAdjust(true)}>Ajustar</Button> : null}<Button icon="atualizar" aria-label="Atualizar" onClick={data.reload} busy={data.busy} />
    </PageHead>
    <div className="filters"><Segmented label="Período" value={q.dias} options={[['1', '24 horas'], ['7', '7 dias'], ['30', '30 dias'], ['180', '180 dias']]} onChange={(dias) => go({ ...q, dias })} />
      <Select label="Tipo" value={q.tipo} onChange={(tipo) => go({ ...q, tipo })} options={[['', 'Todos'], ...Object.entries(ATTACK).map(([k, t]): [string, string] => [k, t])]} /></div>
    <View of={data} height={480}>{(d) => {
      const extra = more?.of === d ? more : null;
      const list = [...d.eventos, ...(extra?.list ?? [])];
      const load = async () => { const r = await call<Guard>(`ia?${qs({ ...q, antes: String(list.at(-1)!.id) })}`); setMore({ of: d, list: [...(extra?.list ?? []), ...r.eventos], rest: r.mais }); };
      const a = d.ajustes;
      const off = [!a.deteccao && 'a recusa de pedidos indevidos', !a.contencao && 'a pausa automática', !a.iscas && 'os endereços falsos'].filter(Boolean);
      return <>
        {d.integra ? null : <Notice tone="bad" title="A sequência de eventos foi alterada">Alguém mexeu direto no arquivo do banco. Compare com um backup e reveja quem usa o PC do servidor.</Notice>}
        {off.length ? <Notice tone="warn" title="Parte da proteção está desligada">Desligado: {off.join(', ')}. As respostas continuam sendo conferidas.</Notice> : null}
        <div className="stats six">
          <Tile icon="conta" label="Perguntas à IA" value={d.perguntas} note={`IA ${ENGINE[d.ia.estado] ?? d.ia.estado}`} />
          <Tile icon="seguranca" label="Tentativas" value={d.ataques} note={plural(d.recusadas, 'recusada na entrada', 'recusadas na entrada')} />
          <Tile icon="proibido" label="Respostas barradas" value={d.barradas} note={`${plural(d.corrigidas, 'resposta refeita', 'respostas refeitas')} por erro ou contato`} />
          <Tile icon="pausa" label="Pausas da IA" value={d.pausas} note={`De ${plural(a.pausa, 'minuto', 'minutos')}, só na conta`} />
          <Tile icon="alerta" label="Endereços falsos" value={d.iscas} note="O app nunca chama nenhum" />
          <Tile icon="info" label="Nomes suspeitos" value={d.dados} note="Ordem ou contato em um lançamento" />
        </div>
        <div className="two">
          <div><Card title="Tentativas por dia" note="Recusadas, barradas ou que levaram a uma pausa"><Chart label="Tentativas" unit={['tentativa', 'tentativas']} kind="bars" days={d.serie.map((p) => p.dia)} values={d.serie.map((p) => p.tentativas)} /></Card></div>
          <div><Card title="Contas em observação" note="A pontuação cai pela metade a cada meia hora">{d.contas.length ? <ul className="rows">{d.contas.map((c) => <li key={c.id}><div><b><Person of={c} me={me} /></b><span>{plural(c.risco, 'ponto', 'pontos')}{c.pausa ? ` · IA em pausa até ${new Date(c.pausa).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}</span></div>{acts ? <Button onClick={() => setFree(c)}>Liberar</Button> : <Badge tone={RISK[c.nivel].tone}>{RISK[c.nivel].label}</Badge>}</li>)}</ul> : <Empty icon="ok" title="Nenhuma agora" />}</Card></div>
        </div>
        {list.length ? <Card title="Histórico" flush><Table label="Histórico de segurança do Patrick" rows={list} columns={[
          { head: 'O quê', main: true, cell: (e) => <><b>{ATTACK[e.categoria] ?? e.categoria}</b><small>{RULE[e.regra] ?? e.regra}</small></> }, { head: 'Conta', cell: (e) => <Person of={e.conta} me={me} /> },
          { head: 'Risco', cell: (e) => (e.conta ? <Badge tone={RISK[e.nivel].tone}>{RISK[e.nivel].label}</Badge> : 'Sem conta') }, { head: 'Resultado', cell: (e) => <Badge tone={DID[e.acao]?.tone ?? 'mute'}>{DID[e.acao]?.label ?? e.acao}</Badge> }, { head: 'Quando', cell: (e) => ago(e.quando) },
          { head: 'Detalhes', end: true, cell: (e) => <Button onClick={() => setOpen(e)}>Ver</Button> },
        ]} />{(extra ? extra.rest : d.mais) ? <nav className="pager" aria-label="Páginas"><Button onClick={() => void load()}>Mostrar mais</Button></nav> : null}</Card> : <Card title="Histórico"><Empty icon="escudo" title={q.tipo ? 'Nada deste tipo no período' : 'Nenhuma tentativa no período'} /></Card>}
        {adjust ? <Adjust d={d} onClose={() => setAdjust(false)} onDone={data.reload} /> : null}
      </>;
    }}</View>
    {free ? <ActionDialog title={`Liberar ${free.usuario}`} text="A pontuação volta a zero e a IA volta a responder já. O histórico continua." button="Liberar" path="ia/liberar" body={{ id: free.id }} done="Conta liberada" onClose={() => setFree(null)} onDone={data.reload} /> : null}
    {open ? <Dialog title={ATTACK[open.categoria] ?? open.categoria} onClose={() => setOpen(null)}><Facts items={[
      ['O que acusou', RULE[open.regra] ?? open.regra], ['Camada', LAYER[open.camada] ?? open.camada], ['Resultado', DID[open.acao]?.label ?? open.acao], ['Pontos', `${open.pontos} neste evento, ${open.risco} no total`], ['Conta', <Person of={open.conta} me={me} />], ['Sessão', open.sessao ? <code>{open.sessao}</code> : 'Nenhuma'],
      ['Usando', open.ferramenta ? <code>{open.ferramenta}</code> : 'Nada'], ['Aparelho', open.aparelho ?? 'Não informado'], ['Endereço de rede', open.ip ?? 'Não informado'], ['Quando', moment(open.quando)], ['Registro', String(open.id)],
    ]} /><p className="fine">O texto da pergunta não é guardado.</p><div className="foot"><Button onClick={() => setOpen(null)}>Fechar</Button></div></Dialog> : null}
  </>;
}
