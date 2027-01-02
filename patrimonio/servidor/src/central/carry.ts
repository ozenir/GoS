import { CENTRAL_LOCKS, type Db, lastId } from '../db.ts';
import { depart } from '../spaces.ts';
import type { Vault } from '../vault.ts';
import { moveEvents } from '../guarda/eventos.ts';
import { moveTrail } from './trail.ts';

const ADMIN = ['id', 'uid', 'usuario', 'total', 'permissoes', 'senha', 'senha_em', 'segredo', 'passo', 'criada', 'bloqueada', 'removida'] as const;
type Value = string | number | null | Uint8Array;

/** `table` é escolhida neste arquivo. As colunas são as mesmas: os dois bancos já estão na mesma versão. */
function copy(from: Db, to: Db, table: string): void {
  for (const r of from.all(`SELECT * FROM ${table}`)) { const v = Object.values(r) as Value[]; to.run(`INSERT INTO ${table} VALUES (${v.map(() => '?').join(', ')})`, ...v); }
}

/** Um backup restaurado não devolve administradores, permissões, auditoria, suspensões ou famílias ao que eram. */
export function keepCentral(from: Db, oldVault: Vault, to: Db, newVault: Vault, now: number): void {
  to.run('DELETE FROM central_sessoes');
  to.run('DELETE FROM central_convites');
  // Servidor novo, ainda sem administradores: valem os do backup.
  if (from.get('SELECT 1 FROM central_admins')) {
    to.run('DROP TRIGGER central_auditoria_sem_exclusao');
    to.run('DELETE FROM central_auditoria');
    to.run(CENTRAL_LOCKS[1]);
    to.run("DELETE FROM meta WHERE chave = 'central:topo'");
    to.run('DELETE FROM central_admins');
    for (const a of from.all('SELECT * FROM central_admins')) {
      const label = `totp:${a.uid}`;
      const secret = newVault.seal('central', label, oldVault.open('central', label, a.segredo as Uint8Array));
      to.run(`INSERT INTO central_admins (${ADMIN.join(', ')}) VALUES (${ADMIN.map(() => '?').join(', ')})`, ...ADMIN.map((c) => (c === 'segredo' ? secret : a[c] as Value)));
    }
    for (const c of from.all('SELECT * FROM central_codigos')) to.run('INSERT INTO central_codigos VALUES (?, ?)', Number(c.admin_id), String(c.chave));
    moveTrail(from, oldVault, to, newVault);
    copy(from, to, 'central_avisos');
  }
  // Alertas e medições falam deste servidor agora, não de quando o backup foi feito.
  for (const t of ['central_alertas', 'central_saude']) { to.run(`DELETE FROM ${t}`); copy(from, to, t); }
  // Um backup antigo também não apaga as tentativas contra o Patrick, os ajustes de proteção nem uma pausa em curso.
  moveEvents(from, oldVault, to, newVault);
  to.run('DELETE FROM ia_uso');
  copy(from, to, 'ia_uso');
  to.run("DELETE FROM limites WHERE chave LIKE 'ia-%'");
  for (const l of from.all("SELECT * FROM limites WHERE chave LIKE 'ia-%'")) to.run('INSERT INTO limites VALUES (?, ?, ?, ?)', String(l.chave), Number(l.n), Number(l.ate), Number(l.quando));
  to.run("DELETE FROM meta WHERE chave = 'central:alertas'");
  const seen = from.get("SELECT valor FROM meta WHERE chave = 'central:alertas'");
  if (seen) to.run("INSERT INTO meta VALUES ('central:alertas', ?)", String(seen.valor));

  for (const c of from.all('SELECT c.id, c.uid, c.papel, o.uid AS familia, o.nome, o.criada FROM contas c JOIN organizacoes o ON o.id = c.organizacao_id')) {
    const old = to.get('SELECT c.id, o.uid AS familia FROM contas c JOIN organizacoes o ON o.id = c.organizacao_id WHERE c.uid = ?', String(c.uid));
    if (!old) continue;
    const id = Number(old.id);
    if (old.familia !== c.familia) {
      let org = to.get('SELECT id FROM organizacoes WHERE uid = ?', String(c.familia))?.id;
      if (org === undefined) { to.run('INSERT INTO organizacoes (uid, nome, criada) VALUES (?, ?, ?)', String(c.familia), String(c.nome), Number(c.criada)); org = lastId(to); }
      depart(to, id, Number(org), now);
      to.run('UPDATE contas SET organizacao_id = ?, papel = ? WHERE id = ?', Number(org), String(c.papel), id);
    }
    to.run('DELETE FROM central_situacoes WHERE conta_id = ?', id);
    const s = from.get('SELECT * FROM central_situacoes WHERE conta_id = ?', Number(c.id));
    if (s) to.run('INSERT INTO central_situacoes VALUES (?, ?, ?, ?, ?)', id, String(s.situacao), s.ate as Value, s.motivo as Value, Number(s.em));
    for (const d of from.all('SELECT dia, vista FROM acessos WHERE conta_id = ?', Number(c.id))) to.run('INSERT INTO acessos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET vista = MAX(vista, excluded.vista)', id, String(d.dia), Number(d.vista));
  }
  for (const o of from.all('SELECT id, uid, nome FROM organizacoes')) {
    const org = to.get('SELECT id FROM organizacoes WHERE uid = ?', String(o.uid))?.id;
    if (org === undefined) continue;
    to.run('UPDATE organizacoes SET nome = ? WHERE id = ?', String(o.nome), Number(org));
    to.run('DELETE FROM central_familias WHERE organizacao_id = ?', Number(org));
    const f = from.get('SELECT f.suspensa, f.motivo, c.uid FROM central_familias f LEFT JOIN contas c ON c.id = f.responsavel_id WHERE f.organizacao_id = ?', Number(o.id));
    if (f) to.run('INSERT INTO central_familias VALUES (?, ?, ?, (SELECT id FROM contas WHERE uid = ? AND organizacao_id = ?))', Number(org), f.suspensa as Value, f.motivo as Value, f.uid as Value, Number(org));
  }
  for (const o of to.all('SELECT id, uid FROM organizacoes o WHERE NOT EXISTS (SELECT 1 FROM contas WHERE organizacao_id = o.id)')) {
    if (!from.get('SELECT 1 FROM organizacoes WHERE uid = ?', String(o.uid))) to.run('DELETE FROM organizacoes WHERE id = ?', Number(o.id));
  }
}
