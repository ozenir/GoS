import { listBackups } from '../backup.ts';
import { clean, network, shortCode } from '../accounts.ts';
import type { Db, Row } from '../db.ts';
import { fail } from '../errors.ts';
import { take, takeOrFail } from '../limits.ts';
import { emailAddress } from '../mail.ts';
import { sha } from '../sessions.ts';
import type { State } from '../state.ts';
import type { Admin, Body } from './admins.ts';
import { HEALTH } from './health.ts';
import { settings } from '../guarda/ajustes.ts';
import { bandOf } from '../guarda/risco.ts';
import { verifyEvents } from '../guarda/eventos.ts';
import { verify } from './trail.ts';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const ALERT = {
  /** Erros de senha em uma hora que viram alerta: contra uma conta, de um endereço, e contra a própria Central. */
  account: 10, network: 20, central: 5,
  /** Enquanto houver pelo menos estes, o ataque não acabou. */
  still: 3,
  /** Mensagens por hora. O que passar disso vai junto na próxima. */
  mails: 12,
  keep: 365 * DAY, code: 30 * MIN,
} as const;

type Module = 'sistema' | 'seguranca' | 'admins';
interface Alert { chave: string; modulo: Module; nivel: 'grave' | 'aviso'; titulo: string; /** Nunca leva o nome de uma conta: ele é buscado na hora, por `alvo`. */ texto: string; alvo?: string | null; admin?: number | null }

const when = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
const gb = (n: number) => `${(n / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB`;
const span = (ms: number) => { const m = Math.round(ms / MIN); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

// ───────────── Abrir e fechar ─────────────

/** Um alerta por condição: enquanto ela durar, só o texto é atualizado. */
function raise(db: Db, a: Alert, now: number): void {
  if (db.run('UPDATE central_alertas SET texto = ? WHERE chave = ? AND resolvido IS NULL', a.texto, a.chave)) return;
  db.run('INSERT INTO central_alertas (chave, modulo, nivel, pontual, titulo, texto, alvo, admin_id, aberto) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)', a.chave, a.modulo, a.nivel, a.titulo, a.texto, a.alvo ?? null, a.admin ?? null, now);
}
const clear = (db: Db, key: string, now: number) => db.run('UPDATE central_alertas SET resolvido = ? WHERE chave = ? AND pontual = 0 AND resolvido IS NULL', now, key);
/** Um fato: aparece uma vez e fica até alguém dizer que viu. */
export function report(db: Db, a: Alert, now: number): void {
  if (db.get('SELECT 1 FROM central_alertas WHERE chave = ?', a.chave)) return;
  db.run('INSERT INTO central_alertas (chave, modulo, nivel, pontual, titulo, texto, alvo, admin_id, aberto) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)', a.chave, a.modulo, a.nivel, a.titulo, a.texto, a.alvo ?? null, a.admin ?? null, now);
}

// ───────────── O que vira alerta ─────────────

/** Condições do servidor, lidas das últimas medições. `null`: não dá para saber agora, então nada muda. */
export function judge(ctx: State, now: number): void {
  const db = ctx.central;
  const rows = db.all('SELECT * FROM central_saude ORDER BY quando DESC LIMIT 3');
  const [last] = rows;
  const set = (holds: boolean | null, a: Alert) => { if (holds) raise(db, a, now); else if (holds === false) clear(db, a.chave, now); };
  const isOpen = (key: string) => !!db.get('SELECT 1 FROM central_alertas WHERE chave = ? AND resolvido IS NULL', key);
  const sys = (chave: string, nivel: Alert['nivel'], titulo: string, texto: string): Alert => ({ chave, modulo: 'sistema', nivel, titulo, texto });

  if (last) {
    const free = Number(last.disco);
    // Uma folga para fechar: no limite, o alerta não fica abrindo e fechando.
    const under = (key: string, limit: number) => free < (isOpen(key) ? limit * 1.2 : limit);
    const critical = under('disco-critico', HEALTH.diskCritical);
    set(critical, sys('disco-critico', 'grave', 'O disco do servidor está quase cheio', `Restam ${gb(free)}. Sem espaço, o servidor para de gravar e os backups falham. Libere espaço no PC.`));
    set(!critical && under('disco', HEALTH.diskLow), sys('disco', 'aviso', 'Pouco espaço no disco do servidor', `Restam ${gb(free)} de ${gb(Number(last.disco_total))}. Libere espaço no PC.`));
    const three = rows.length === 3;
    set(three ? rows.every((r) => Number(r.memoria) < HEALTH.memoryLow * Number(r.memoria_total)) : null, sys('memoria', 'aviso', 'Pouca memória livre no servidor', 'O PC está com menos de 5% de memória livre há mais de 10 minutos. Feche programas que não usa ou reinicie o PC.'));
    set(last.endereco === null || !three ? null : rows.every((r) => r.endereco === 0) ? true : last.endereco === 1 ? false : null,
      sys('endereco', 'grave', 'O endereço do app não responde', 'Três testes seguidos falharam. Confira se o Tailscale está aberto e conectado no PC do servidor. Até voltar, os aparelhos não sincronizam.'));
  }
  const errors = Number(db.get('SELECT SUM(erros) AS n FROM central_saude WHERE quando >= ?', now - HOUR)?.n ?? 0);
  set(errors >= 5 ? true : errors ? null : false, sys('erros', 'aviso', 'O servidor está com erros internos', `${errors} pedidos falharam na última hora. Os detalhes ficam em servidor.log, na pasta de dados.`));

  const copies = listBackups(ctx.backupDir);
  const late = !!last && now - Math.max(0, ...copies.map((b) => b.quando)) > HEALTH.backupLate;
  set(!!ctx.lastProblem || late, sys('backup', 'grave', 'O backup não está em dia', ctx.lastProblem ?? 'Nenhum backup foi feito nos últimos dois dias.'));
  const mail = ctx.mail.summary();
  set(!!mail?.problema, sys('correio', 'aviso', 'O servidor não consegue enviar e-mails', mail?.problema ?? ''));

  attacks(ctx, now);
}

function attacks(ctx: State, now: number): void {
  const db = ctx.central;
  const from = now - HOUR;
  const live = new Set<string>();
  const known = new Set(db.all("SELECT chave FROM central_alertas WHERE chave LIKE 'ataque%' AND resolvido IS NULL").map((r) => String(r.chave)));
  const mark = (n: number, limit: number, a: Omit<Alert, 'modulo' | 'nivel'>) => {
    if (n < (known.has(a.chave) ? ALERT.still : limit)) return;
    live.add(a.chave);
    raise(db, { ...a, modulo: 'seguranca', nivel: 'grave' }, now);
  };
  const FAILED = "evento = 'entrada' AND resultado = 'falha' AND quando >= ?";
  for (const r of db.all(`SELECT c.uid, COUNT(*) AS n FROM auditoria a JOIN contas c ON c.id = a.conta_id WHERE a.${FAILED} GROUP BY c.id ORDER BY n DESC LIMIT 20`, from)) {
    mark(Number(r.n), ALERT.account, { chave: `ataque-conta:${r.uid}`, titulo: 'Muitas senhas erradas contra uma conta', texto: `${r.n} tentativas recusadas na última hora. O servidor já faz quem tenta esperar cada vez mais. Fale com a pessoa e, se não for ela, bloqueie a conta.`, alvo: String(r.uid) });
  }
  // Uma pessoa com IPv6 tem milhões de endereços: conta a rede dela.
  const nets = new Map<string, number>();
  for (const r of db.all(`SELECT ip, COUNT(*) AS n FROM auditoria WHERE ${FAILED} AND ip IS NOT NULL GROUP BY ip`, from)) { const k = network(String(r.ip)); nets.set(k, (nets.get(k) ?? 0) + Number(r.n)); }
  for (const [ip, n] of [...nets].sort((a, b) => b[1] - a[1]).slice(0, 20)) mark(n, ALERT.network, { chave: `ataque-rede:${ip}`, titulo: 'Muitas senhas erradas de um mesmo endereço', texto: `${n} tentativas recusadas na última hora, vindas de ${ip}.` });
  const central = Number(db.get(`SELECT COUNT(*) AS n FROM central_auditoria WHERE ${FAILED}`, from)?.n);
  mark(central, ALERT.central, { chave: 'ataque-central', titulo: 'Tentativas de entrar na Central', texto: `${central} entradas recusadas na última hora. Só quem está na sua rede privada chega a esta tela: confira os aparelhos no Tailscale.` });
  for (const k of known) if (!live.has(k)) clear(db, k, now);
}

const CURSOR = 'central:alertas';
type Rule = (r: Row) => Omit<Alert, 'chave'> | null;
const fact = (modulo: Module, nivel: Alert['nivel'], titulo: string, texto: string): Rule => (r) => ({ modulo, nivel, titulo, texto, alvo: r.alvo_tipo === 'usuario' ? String(r.alvo) : null });
/** O que é raro e importante o bastante para alguém conferir, mesmo que tenha sido um administrador a fazer. */
const RULES: Record<string, Rule> = {
  'admin.criado': fact('admins', 'aviso', 'Novo administrador na Central', 'Um convite foi aceito. Confira em Administradores se você reconhece a pessoa.'),
  'admin.recuperado': fact('admins', 'grave', 'Acesso de um administrador refeito', 'A senha e o autenticador foram trocados. Se não foi combinado, bloqueie o acesso em Administradores.'),
  'admin.removido': fact('admins', 'aviso', 'Administrador removido', 'Uma pessoa perdeu o acesso à Central.'),
  'admin.permissoes': (r) => (r.detalhe === 'super admin' ? { modulo: 'admins', nivel: 'grave', titulo: 'Administrador virou Super Admin', texto: 'Uma pessoa passou a poder tudo na Central.' } : null),
  'usuario.exclusao': fact('seguranca', 'aviso', 'Conta marcada para exclusão', 'Em 7 dias, ela e todas as finanças dela serão apagadas. Até lá, dá para desistir na página da conta.'),
  'usuario.exportado': fact('admins', 'aviso', 'Lista de usuários exportada', 'Um administrador baixou a planilha com nomes e e-mails.'),
  'auditoria.exportada': fact('admins', 'aviso', 'Auditoria exportada', 'Um administrador baixou a planilha da auditoria.'),
  'backup.restaurado': fact('sistema', 'grave', 'Um backup foi restaurado', 'O servidor voltou ao estado de um backup, pelo painel do PC. Todos precisam entrar de novo no app.'),
  'chave.trocada': fact('sistema', 'aviso', 'Chave de recuperação trocada', 'A troca foi feita no painel do PC. Guarde a chave nova fora dele.'),
};
/** Lê o que há de novo nas duas auditorias. Uma hora de alcance: um banco restaurado não repete o passado. */
export function scan(ctx: State, now: number): void {
  const db = ctx.central;
  const top = { trilha: Number(db.get('SELECT MAX(id) AS n FROM central_auditoria')?.n ?? 0), app: Number(db.get('SELECT MAX(id) AS n FROM auditoria')?.n ?? 0), ia: Number(db.get('SELECT MAX(id) AS n FROM ia_eventos')?.n ?? 0) };
  const saved = db.get('SELECT valor FROM meta WHERE chave = ?', CURSOR)?.valor;
  if (saved !== undefined) {
    const at = JSON.parse(String(saved)) as typeof top;
    if (at.trilha === top.trilha && at.app === top.app && at.ia === top.ia) return;
    guard(db, at.ia ?? 0, now);
    for (const r of db.all('SELECT * FROM central_auditoria WHERE id > ? AND quando >= ? ORDER BY id LIMIT 500', at.trilha, now - HOUR)) {
      if (r.resultado !== 'ok') continue;
      const chave = `trilha:${r.id}:${r.quando}`;
      if (r.evento === 'entrada') {
        const a = newAccess(db, r);
        if (a) report(db, { ...a, chave }, Number(r.quando));
        continue;
      }
      const a = Object.hasOwn(RULES, String(r.evento)) ? RULES[String(r.evento)](r) : null;
      if (a) report(db, { ...a, chave }, Number(r.quando));
    }
    for (const r of db.all("SELECT a.quando, c.uid FROM auditoria a JOIN contas c ON c.id = a.conta_id WHERE a.id > ? AND a.quando >= ? AND a.evento = 'sessao.reuso' ORDER BY a.id LIMIT 500", at.app, now - HOUR)) {
      report(db, { chave: `reuso:${r.uid}:${new Date(Number(r.quando)).toDateString()}`, modulo: 'seguranca', nivel: 'grave', titulo: 'Chave de sessão usada em dois lugares', texto: 'A sessão foi encerrada por segurança. A chave pode ter sido copiada: peça para a pessoa trocar a senha.', alvo: String(r.uid) }, Number(r.quando));
    }
  }
  db.run('INSERT OR REPLACE INTO meta VALUES (?, ?)', CURSOR, JSON.stringify(top));
}
/** Tentativas contra o Patrick. Um alerta por conta e por dia; o texto diz o tipo, nunca o que foi escrito. */
function guard(db: Db, after: number, now: number): void {
  const s = settings(db);
  for (const r of db.all("SELECT * FROM ia_eventos WHERE id > ? AND quando >= ? AND categoria <> 'revisao' ORDER BY id LIMIT 500", after, now - HOUR)) {
    const day = new Date(Number(r.quando)).toDateString();
    const add = (kind: string, nivel: Alert['nivel'], titulo: string, texto: string, who = String(r.conta)) => report(db, { chave: `ia-${kind}:${who}:${day}`, modulo: 'seguranca', nivel, titulo, texto, alvo: r.conta === null ? null : String(r.conta) }, Number(r.quando));
    if (r.categoria === 'isca') add('isca', 'grave', 'Alguém procurou uma porta que não existe', r.conta === null ? `Um pedido de ${r.ip} chamou um endereço falso do servidor. Nada foi aberto. O app nunca usa esse endereço.` : 'Um aparelho conectado a esta conta chamou um endereço falso do servidor. Nada foi aberto. O app nunca faz isso: fale com a pessoa e, se não foi ela, encerre as sessões.', r.conta === null ? network(String(r.ip)) : String(r.conta));
    else if (r.categoria === 'dados') add('dados', 'aviso', 'Texto suspeito no nome de uma compra', 'Um lançamento tem ordem, telefone, link ou chave no lugar do nome. O Patrick não leu esse texto. Pode ter vindo de um extrato, de um Pix ou de outra pessoa do espaço.');
    else if (r.acao === 'pausada') add('pausa', 'grave', 'O Patrick pausou a IA de uma conta', 'Foram várias tentativas seguidas de mudar as regras da IA ou tirar dela o que não é da pessoa. As respostas prontas continuam. Veja em Segurança do Patrick.');
    else if (r.camada === 'saida' && r.categoria === 'instrucoes') add('vazou', 'aviso', 'O Patrick quase mostrou as próprias instruções', 'A resposta foi barrada antes de chegar ao aparelho. Não há segredos nas instruções, mas a pergunta passou pela entrada.');
    else if (s.alertas === 'todos' && ['suspeito', 'alto'].includes(bandOf(Number(r.risco), s)) && Number(r.pontos) > 0) add('suspeito', 'aviso', 'Tentativas contra o Patrick', 'Uma conta passou do limite de suspeita. A cota de perguntas dela diminuiu sozinha. Veja em Segurança do Patrick.');
  }
}
/** Um administrador entrou de um aparelho ou de uma rede em que ele nunca tinha entrado. */
function newAccess(db: Db, r: Row): Omit<Alert, 'chave'> | null {
  const before = db.all("SELECT DISTINCT aparelho, ip FROM central_auditoria WHERE evento = 'entrada' AND resultado = 'ok' AND admin_id = ? AND id < ?", Number(r.admin_id), Number(r.id));
  if (!before.length || before.some((b) => b.aparelho === r.aparelho && network(String(b.ip)) === network(String(r.ip)))) return null;
  return { modulo: 'admins', nivel: 'aviso', titulo: 'Novo acesso à Central', texto: `Entrada por ${r.aparelho}, do endereço ${r.ip}, que a pessoa ainda não tinha usado. Se não foi ela, encerre as sessões em Administradores.`, admin: Number(r.admin_id) };
}
/** Uma vez por dia: refaz as contas de toda a auditoria e dos eventos do Patrick. */
export function checkTrail(ctx: State, now: number): void {
  if (verifyEvents(ctx.central, ctx.vault).integra) clear(ctx.central, 'ia-eventos', now);
  else raise(ctx.central, { chave: 'ia-eventos', modulo: 'seguranca', nivel: 'grave', titulo: 'O registro de segurança do Patrick foi alterado', texto: 'A sequência de eventos não confere. Alguém mexeu direto no arquivo do banco: compare com um backup e reveja quem usa o PC do servidor.' }, now);
  const v = verify(ctx.central, ctx.vault);
  if (v.integra) clear(ctx.central, 'auditoria', now);
  else raise(ctx.central, { chave: 'auditoria', modulo: 'sistema', nivel: 'grave', titulo: 'A auditoria da Central foi alterada', texto: `O registro ${v.quebra} não confere. Alguém mexeu direto no arquivo do banco: compare com um backup e reveja quem usa o PC do servidor.` }, now);
}
export function reportOutage(db: Db, from: number, now: number): void {
  report(db, { chave: `queda:${now}`, modulo: 'sistema', nivel: 'aviso', titulo: 'O servidor ficou fora do ar', texto: `De ${when(from)} a ${when(now)} (${span(now - from)}). O PC pode ter sido desligado, suspenso ou reiniciado.` }, now);
}
export const pruneAlerts = (db: Db, now: number): number => db.run('DELETE FROM central_alertas WHERE resolvido < ?', now - ALERT.keep);

// ───────────── Quem vê ─────────────

type Reader = { id: number; total: boolean; permissions: readonly string[] };
const modules = (a: Reader): Module[] => (['sistema', 'seguranca', 'admins'] as const).filter((m) => a.total || a.permissions.includes(`${m}:ver`));
const sees = (a: Reader, r: Row) => modules(a).includes(r.modulo as Module) || r.admin_id === a.id;
const SELECT = 'SELECT x.*, c.usuario AS nome, q.usuario AS sobre, p.usuario AS quem FROM central_alertas x LEFT JOIN contas c ON c.uid = x.alvo LEFT JOIN central_admins q ON q.id = x.admin_id LEFT JOIN central_admins p ON p.id = x.por';
const about = (r: Row) => (r.nome ?? r.sobre) as string | null;
const text = (v: unknown) => (v === null ? null : String(v));

export function listAlerts(ctx: State, a: Admin) {
  const db = ctx.central;
  const show = (r: Row) => ({
    id: Number(r.id), modulo: String(r.modulo), nivel: String(r.nivel), pontual: !!r.pontual, titulo: String(r.titulo), texto: String(r.texto), conta: r.nome === null ? null : { id: String(r.alvo), usuario: String(r.nome) }, admin: text(r.sobre),
    aberto: Number(r.aberto), resolvido: r.resolvido === null ? null : Number(r.resolvido), por: text(r.quem),
  });
  return {
    abertos: db.all(`${SELECT} WHERE x.resolvido IS NULL ORDER BY x.nivel = 'grave' DESC, x.aberto DESC`).filter((r) => sees(a, r)).map(show),
    antigos: db.all(`${SELECT} WHERE x.resolvido IS NOT NULL ORDER BY x.resolvido DESC, x.id DESC LIMIT 300`).filter((r) => sees(a, r)).slice(0, 50).map(show),
  };
}
export function countAlerts(ctx: State, a: Admin): { abertos: number; graves: number } {
  const open = ctx.central.all('SELECT modulo, admin_id, nivel FROM central_alertas WHERE resolvido IS NULL').filter((r) => sees(a, r));
  return { abertos: open.length, graves: open.filter((r) => r.nivel === 'grave').length };
}
/** Só um fato se marca como visto. Uma condição continua aberta até deixar de existir. */
export function acknowledge(ctx: State, a: Admin, b: Body, now: number): number {
  const db = ctx.central;
  const list = db.all('SELECT * FROM central_alertas WHERE resolvido IS NULL AND pontual = 1').filter((r) => sees(a, r) && (b.todos === true || r.id === b.id));
  if (!list.length) return fail(404, 'alerta', 'Este alerta já foi resolvido, ou só some quando o problema acabar.');
  for (const r of list) db.run('UPDATE central_alertas SET resolvido = ?, por = ? WHERE id = ?', now, a.id, Number(r.id));
  return list.length;
}

// ───────────── Avisos por e-mail ─────────────

/** Junta o que há de novo em uma mensagem por pessoa, só com o que ela pode ver na Central. */
export function deliver(ctx: State, now: number): void {
  const db = ctx.central;
  if (!ctx.mail.ready()) return;
  const opened = db.all(`${SELECT} WHERE x.enviado IS NULL AND x.resolvido IS NULL AND (x.pontual = 0 OR x.aberto >= ?) ORDER BY x.nivel = 'grave' DESC, x.aberto`, now - DAY);
  const closed = db.all(`${SELECT} WHERE x.enviado IS NOT NULL AND x.pontual = 0 AND x.resolvido IS NOT NULL AND x.encerrado IS NULL ORDER BY x.resolvido`);
  if (!opened.length && !closed.length) return;
  const readers = db.all('SELECT v.email, v.graves, a.id, a.usuario, a.total, a.permissoes FROM central_avisos v JOIN central_admins a ON a.id = v.admin_id WHERE v.email IS NOT NULL AND a.bloqueada IS NULL AND a.removida IS NULL');
  if (!readers.length || !take(db, 'central-alertas', ALERT.mails, HOUR, now)) return;
  const url = ctx.centralAddress();
  for (const p of readers) {
    const reader = { id: Number(p.id), total: !!p.total, permissions: JSON.parse(String(p.permissoes)) as string[] };
    const mine = (r: Row) => sees(reader, r) && (!p.graves || r.nivel === 'grave');
    const now_ = opened.filter(mine), over = closed.filter(mine);
    const n = now_.length + over.length;
    if (!n) continue;
    const name = (r: Row) => (about(r) ? ` (${about(r)})` : '');
    const lines = [...now_.map((r) => `${r.nivel === 'grave' ? 'Grave: ' : ''}${r.titulo}${name(r)}. ${r.texto}`), ...over.map((r) => `Resolvido: ${r.titulo}${name(r)}.`)];
    const first = now_[0] ?? over[0];
    ctx.mail.send({
      to: String(p.email), name: String(p.usuario), subject: n > 1 ? `${n} novidades nos alertas do servidor` : now_.length ? String(first.titulo) : `Resolvido: ${first.titulo}`,
      lines: lines.length > 12 ? [...lines.slice(0, 12), `E mais ${lines.length - 12}. Veja todos na Central.`] : lines,
      ...(url ? { button: { label: 'Abrir a Central', url: `${url}/admin/#/alertas` } } : {}),
    });
  }
  for (const r of opened) db.run('UPDATE central_alertas SET enviado = ? WHERE id = ?', now, Number(r.id));
  for (const r of closed) db.run('UPDATE central_alertas SET encerrado = ? WHERE id = ?', now, Number(r.id));
}

const mine = (db: Db, a: Admin) => db.get('SELECT * FROM central_avisos WHERE admin_id = ?', a.id);
export function readSubscription(ctx: State, a: Admin, now: number) {
  const r = mine(ctx.central, a);
  return { email: text(r?.email ?? null), pendente: r && r.novo !== null && Number(r.expira) >= now ? String(r.novo) : null, graves: !!r?.graves, correio: ctx.mail.ready() };
}
/** O endereço só passa a valer com o código que chega nele: um erro de digitação não manda alertas para um estranho. */
export function subscribe(ctx: State, a: Admin, b: Body, now: number): string {
  const db = ctx.central;
  const old = mine(db, a);
  const graves = b.graves === true ? 1 : 0;
  db.run('INSERT INTO central_avisos (admin_id, graves) VALUES (?, ?) ON CONFLICT DO UPDATE SET graves = excluded.graves', a.id, graves);
  const email = b.email === '' ? '' : emailAddress(b.email);
  if (email === (old?.email ?? null)) { db.run('UPDATE central_avisos SET novo = NULL, codigo = NULL WHERE admin_id = ?', a.id); return graves ? 'só os graves' : 'todos'; }
  const warn = () => { if (old?.email) ctx.mail.send({ to: String(old.email), name: a.user, subject: 'Os alertas saem deste e-mail', lines: ['Pediram para os alertas da Central deixarem de chegar aqui.', 'Se não foi você, entre na Central, troque sua senha e avise outro Super Admin.'] }); };
  if (!email) {
    db.run('UPDATE central_avisos SET email = NULL, novo = NULL, codigo = NULL WHERE admin_id = ?', a.id);
    warn();
    return 'desligados';
  }
  if (!ctx.mail.ready()) fail(409, 'correio', 'O servidor ainda não envia e-mails. Ligue o envio no painel do PC.');
  takeOrFail(db, `central-aviso-email:${a.id}`, 5, HOUR, now);
  const c = shortCode();
  db.run('UPDATE central_avisos SET novo = ?, codigo = ?, expira = ? WHERE admin_id = ?', email, sha(c.raw), now + ALERT.code, a.id);
  ctx.mail.send({ to: email, name: a.user, subject: 'Confirme o e-mail dos alertas', lines: ['Digite este código na Central, em Minha conta, para receber aqui os alertas do servidor.', c.shown, 'Vale por 30 minutos. Se não foi você que pediu, ignore esta mensagem.'] });
  if (old?.email) warn();
  return 'aguardando confirmação';
}
export function confirmSubscription(ctx: State, a: Admin, b: Body, now: number): string {
  const db = ctx.central;
  takeOrFail(db, `central-aviso-codigo:${a.id}`, 10, HOUR, now);
  if (!db.run('UPDATE central_avisos SET email = novo, novo = NULL, codigo = NULL, expira = NULL WHERE admin_id = ? AND codigo = ? AND expira >= ?', a.id, sha(clean(b.codigo)), now)) return fail(400, 'codigo', 'Código incorreto ou vencido. Confira a mensagem ou peça outro.');
  return 'confirmado';
}
