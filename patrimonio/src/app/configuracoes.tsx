import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { clearExports, type Exported, exportBackup, host, isCustomId, lastStorageError, lock, pickStatement, useAccount, useCategories, useFinance, useSync } from '@/core';
import { DemoTag, InlineError, Notice, Segmented, Toggle } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { confirm, errorMessage, toast } from '@/ui/components/Feedback';
import { TextField } from '@/ui/components/Form';
import { CategoryTile, Icon } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { capitalize } from '@/ui/domain/format';
import { Install } from '@/ui/domain/Install';
import { ProfilePhoto } from '@/ui/domain/ProfilePhoto';
import { space, useTheme } from '@/ui/theme';
import { SpaceList, useOpenSpace, useSpaces } from '@/ui/domain/Spaces';
import { SYNC } from '@/ui/domain/syncLabel';
import { ExportResult } from '@/ui/domain/ExportResult';
import { Spot } from '@/ui/tour/Spot';

export default function Configuracoes() {
  const { c, cat } = useTheme();
  const profile = useFinance((s) => s.profile);
  const settings = useFinance((s) => s.settings);
  const demo = useFinance((s) => s.demo);
  const rules = useFinance((s) => s.rules);
  const setProfile = useFinance((s) => s.setProfile);
  const setSettings = useFinance((s) => s.setSettings);
  const removeRule = useFinance((s) => s.removeRule);
  const restore = useFinance((s) => s.restoreBackup);
  const categories = useCategories();
  const ownCategories = categories.filter((x) => isCustomId(x.id)).length;
  const erase = useFinance((s) => s.eraseAll);
  const startEmpty = useFinance((s) => s.startEmpty);
  const linked = useFinance((s) => !!s.link);
  const user = useFinance((s) => s.link?.user);
  const manager = useAccount((s) => !!s.me?.permissoes.includes('usuarios:ver'));
  const spaces = useSpaces();
  const sharing = useAccount((s) => !!s.me?.espacos) || spaces.length > 0;
  const shared = useOpenSpace();
  const sync = useSync((s) => s.status);
  const [name, setName] = useState(profile.name);
  const [error, setError] = useState<string | null>(null);
  const [canLock, setCanLock] = useState(false);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    let alive = true;
    lock.isAvailable().then((ok) => { if (alive) setCanLock(ok); });
    return () => { alive = false; };
  }, []);

  const [out, setOut] = useState<Exported | null>(null);
  const attempt = async (f: () => void | Promise<unknown>) => {
    setError(null);
    try {
      await f();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const saveName = () => attempt(() => {
    if (name.trim() === profile.name) return;
    if (!name.trim()) { setName(profile.name); return; }
    setProfile({ name: name.trim() });
  });

  // Exige a confirmação de identidade antes de ligar ou desligar.
  const toggleLock = (on: boolean) => attempt(async () => {
    if (on && !(await lock.isAvailable())) throw new Error('Ative biometria ou senha nos ajustes do aparelho para bloquear o app.');
    if (await lock.authenticate()) setSettings({ appLock: on });
  });

  return (
    <Screen title="Configurações" demoNotice={false}>
      <Spot id="config.perfil" style={{ gap: space.xxl }}>
      <View style={{ alignItems: 'center', gap: space.md }}>
        <ProfilePhoto attempt={attempt} />
        {demo ? <View><DemoTag /></View> : null}
      </View>
      <InlineError message={error ?? (lastStorageError() ? 'Não foi possível salvar no aparelho. Verifique o espaço livre e exporte um backup.' : null)} />
      <Group title="Perfil">
        <TextField first label="Nome" value={name} onChange={setName} onBlur={saveName} onSubmitEditing={saveName} maxLength={40} autoCapitalize="words" returnKeyType="done" />
      </Group>
      </Spot>
      {linked && sharing ? (
        <Spot id="config.modo">
        <SpaceList title="Modo da conta" footer={spaces.length ? 'O app inteiro mostra só o que está no modo escolhido, e é nele que fica o que você registra.' : undefined}>
          <Row icon="casa-nossa" iconColor={cat(7)} title="Espaços compartilhados" sub={spaces.length ? 'Pessoas e convites' : 'Para a família registrar junto'} chevron href="/espacos" />
        </SpaceList>
        </Spot>
      ) : null}
      <Spot id="config.aparencia">
      <View style={{ gap: space.sm }}>
        <Txt variant="sub" tone="secondary" style={{ marginLeft: space.lg }}>Aparência</Txt>
        <Segmented label="Tema" value={settings.theme} onChange={(theme) => setSettings({ theme })} options={[{ value: 'system', label: 'Automático' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Escuro' }]} />
      </View>
      </Spot>
      <Spot id="config.privacidade">
      <Group title="Privacidade" footer={canLock ? 'Ao sair do app, a tela é coberta e a volta pede biometria ou senha.' : Platform.OS === 'web' ? 'O bloqueio usa a biometria do celular e não funciona no navegador.' : 'Para bloquear o app, ative biometria ou senha nos ajustes deste aparelho.'}>
        <Row first icon="eye-off" iconColor={cat(0)} title="Ocultar valores" trailing={<Toggle label="Ocultar valores" value={settings.hideValues} onChange={(hideValues) => setSettings({ hideValues })} />} />
        <Row icon="fingerprint-pattern" iconColor={cat(2)} title="Bloquear o app" trailing={<Toggle label="Bloquear o app" disabled={!canLock && !settings.appLock} value={settings.appLock} onChange={toggleLock} />} />
      </Group>
      </Spot>
      <Group title="Categorias">
        <Row first icon="tags" iconColor={cat(6)} title="Categorias" value={ownCategories ? (ownCategories === 1 ? '1 sua' : `${ownCategories} suas`) : undefined} chevron href="/categorias" />
        <Row icon="lightbulb" iconColor={cat(1)} title="Regras aprendidas" value={String(rules.length)} chevron onPress={() => setShowRules(true)} />
      </Group>
      <Install />
      <Spot id="config.servidor">
      <Group title={linked ? 'Conta' : 'Servidor'} footer={linked ? undefined : 'Os mesmos dados em todos os seus aparelhos, com backup automático no seu PC.'}>
        {linked
          ? <Row first icon="shield-check" iconColor={cat(4)} title="Conta e segurança" sub={user} value={SYNC[sync].short} chevron href="/servidor" />
          : <Row first icon="refresh-cw" iconColor={cat(4)} title="Sincronização" value="Desligada" chevron href="/servidor" />}
        {manager ? <Row icon="users" iconColor={cat(5)} title="Usuários" chevron href="/usuarios" /> : null}
      </Group>
      </Spot>
      <Spot id="config.backup" style={{ gap: space.md }}>
      <Group title="Seus dados" footer={shared ? `O backup leva só o que está em ${shared.name}, sem criptografia. Para restaurar um, volte para o Pessoal.` : 'O backup contém todos os seus dados, sem criptografia. Guarde em um lugar seguro.'}>
        <Row first icon="upload" iconColor={cat(2)} title="Exportar backup" onPress={() => attempt(async () => { setOut(null); setOut(await exportBackup()); })} chevron />
        {shared ? null : <Row
          icon="history" iconColor={cat(5)}
          title="Restaurar backup"
          chevron
          onPress={() => attempt(async () => {
            const file = await pickStatement();
            if (!file) return;
            if (!(await confirm({ title: 'Restaurar este backup?', message: `Os dados atuais serão substituídos por “${file.name}”${linked ? ', aqui, no servidor e nos outros aparelhos' : ''}.`, confirmLabel: 'Restaurar', destructive: true }))) return;
            restore(file.text);
            setName(useFinance.getState().profile.name);
            toast('Backup restaurado');
          })}
        />}
      </Group>
      <ExportResult value={out} onChange={setOut} onError={(e) => setError(errorMessage(e))} />
      </Spot>
      {demo ? (
        <Card style={{ gap: space.md }}>
          <Txt variant="headline">Pronto para usar com os seus dados?</Txt>
          <Txt variant="callout" tone="secondary">Os dados de demonstração são apagados e você começa com o app limpo.</Txt>
          <Button label="Começar do zero" onPress={() => attempt(async () => { if (await confirm({ title: 'Apagar a demonstração?', message: 'Tudo o que é fictício sai e o app fica pronto para você.', confirmLabel: 'Começar do zero', destructive: true })) { startEmpty(profile.name); toast('Tudo pronto para começar'); } })} />
        </Card>
      ) : null}
      {/* No endereço do servidor, quem quer limpar o navegador sai da conta; quem quer apagar tudo, exclui a conta. */}
      {host.hosted ? null : <Button
        kind="danger"
        icon="trash-2"
        label="Apagar todos os dados"
        onPress={() => attempt(async () => {
          if (await confirm({ title: 'Apagar tudo?', message: `Contas, movimentações, metas e ajustes são apagados deste aparelho. ${linked ? 'O que está no servidor continua lá, e este aparelho deixa de sincronizar.' : 'Não dá para desfazer.'}`, confirmLabel: 'Apagar tudo', destructive: true })) { clearExports(); erase(); }
        })}
      />}
      <Notice icon="shield-check">{linked ? 'Seus dados ficam nos seus aparelhos e no seu servidor. Fora isso, o app só consulta as taxas públicas do Banco Central.' : 'Seus dados ficam neste aparelho e não são enviados. O app só consulta as taxas públicas do Banco Central.'}</Notice>

      <Sheet visible={showRules} onClose={() => setShowRules(false)} title="Regras aprendidas">
        {rules.length ? (
          <Group footer="Criadas quando você muda uma categoria e pede para aprender.">
            {rules.map((r, i) => (
              <Row
                key={r.id}
                first={i === 0}
                leading={<CategoryTile categoryId={r.categoryId} size={36} />}
                title={capitalize(r.pattern)}
                sub={categories.find((x) => x.id === r.categoryId)?.name}
                trailing={<Press accessibilityLabel={`Remover regra ${r.pattern}`} onPress={() => attempt(() => removeRule(r.id))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash-2" size={19} color={c.negative} /></Press>}
              />
            ))}
          </Group>
        ) : <Txt variant="callout" tone="secondary" style={{ paddingVertical: space.lg }}>Ao mudar a categoria de uma movimentação, ative “Aprender para as próximas” e a regra aparece aqui.</Txt>}
      </Sheet>
    </Screen>
  );
}
