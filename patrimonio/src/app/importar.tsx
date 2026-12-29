import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatDate, parseStatement, pickStatement, useCategories, useFinance, type ImportPreview } from '@/core';
import { EmptyState, InlineError, Notice, Tag } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { SelectField } from '@/ui/components/Form';
import { CategoryTile } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { haptic } from '@/ui/haptics';
import { useViewOnly } from '@/ui/domain/Spaces';
import { useMoney } from '@/ui/money';
import { font, space } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const SHOWN = 60;

interface Statement { name: string; text: string; preview: ImportPreview }

const targetOf = (p: ImportPreview) => (p.cardId ? `card:${p.cardId}` : p.accountId ? `acc:${p.accountId}` : null);

/** Repetidas para o destino escolhido: sem ele, o arquivo é comparado sem saber de que conta veio. */
function repeatedRows({ name, text, preview }: Statement, target: string): boolean[] {
  const flags = preview.rows.map((r) => r.duplicate);
  if (targetOf(preview) === target) return flags;
  const data = useFinance.getState();
  const id = target.slice(target.indexOf(':') + 1);
  const only = parseStatement(text, name, { ...data, accounts: data.accounts.filter((a) => a.id === id), cards: data.cards.filter((k) => k.id === id) });
  return flags.map((f, i) => f || (only.rows[i]?.duplicate ?? false));
}

export default function Importar() {
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const categories = useCategories();
  const cards = useFinance((s) => s.cards);
  const run = useFinance((s) => s.importTransactions);
  const viewOnly = useViewOnly();
  const { money } = useMoney();
  const [file, setFile] = useState<Statement | null>(null);
  const [repeats, setRepeats] = useState<boolean[]>([]);
  const preview = file?.preview ?? null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<string>(accounts[0] ? `acc:${accounts[0].id}` : cards[0] ? `card:${cards[0].id}` : '');

  if (viewOnly) return <Screen title="Importar extrato"><EmptyState icon="eye" title="Você só vê este espaço" body="Para importar um extrato, abra o seu Pessoal ou peça acesso a quem é responsável por este." action="Voltar" onAction={goBack} /></Screen>;
  if (!accounts.length && !cards.length) {
    return (
      <Screen title="Importar extrato" demoNotice={false}>
        <EmptyState icon="file-up" title="Primeiro, uma conta" body="O extrato precisa de uma conta para onde ir. Cadastre a sua e volte aqui." action="Cadastrar conta" onAction={() => router.push('/nova/conta')} />
      </Screen>
    );
  }

  const read = async () => {
    setError(null);
    setBusy(true);
    try {
      const picked = await pickStatement();
      if (!picked) return;
      const next = { ...picked, preview: parseStatement(picked.text, picked.name, useFinance.getState()) };
      const to = targetOf(next.preview) ?? target;
      setFile(next);
      setTarget(to);
      setRepeats(repeatedRows(next, to));
    } catch (e) {
      setFile(null);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const retarget = (to: string) => {
    setTarget(to);
    setError(null);
    if (file) setRepeats(repeatedRows(file, to));
  };

  const repeated = repeats.filter(Boolean).length;
  const fresh = (preview?.rows.length ?? 0) - repeated;

  const save = () => {
    if (!preview) return;
    try {
      const isCard = target.startsWith('card:');
      const id = target.slice(target.indexOf(':') + 1);
      const n = run({ ...preview, accountId: isCard ? undefined : id, cardId: isCard ? id : undefined });
      haptic.success();
      toast(n === 0 ? 'Nada novo: tudo já estava registrado' : n === 1 ? '1 movimentação importada' : `${n} movimentações importadas`);
      router.dismissTo('/movimentacoes');
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Screen title="Importar extrato" demoNotice={false} footer={preview && fresh > 0 ? <Button label={fresh === 1 ? 'Importar 1 movimentação' : `Importar ${fresh} movimentações`} onPress={save} /> : undefined}>
      {!preview ? (
        <Spot id="importar.arquivo">
        <Card style={{ gap: space.lg }}>
          <EmptyState compact icon="file-up" title="Escolha o arquivo" body="Baixe o extrato no app ou site do seu banco em OFX (melhor opção) ou CSV." />
          <Button label="Escolher arquivo" icon="folder" busy={busy} onPress={read} />
          <InlineError message={error} />
        </Card>
        </Spot>
      ) : (
        <>
          <Card style={{ gap: space.md }}>
            <Txt variant="headline">{file?.name}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {fresh ? <Tag tone="positive" icon="check" label={fresh === 1 ? '1 nova' : `${fresh} novas`} /> : null}
              {repeated ? <Tag tone="warning" icon="copy" label={repeated === 1 ? '1 já registrada' : `${repeated} já registradas`} /> : null}
            </View>
            <Button small kind="plain" label="Escolher outro arquivo" onPress={read} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
          </Card>
          <InlineError message={error} />
          {preview.errors.length ? <Notice tone="warning" icon="triangle-alert">{preview.errors.slice(0, 3).join(' ')}{preview.errors.length > 3 ? ` E mais ${preview.errors.length - 3}.` : ''}</Notice> : null}
          <Group footer="O que já está registrado é marcado e não entra de novo.">
            <SelectField first label="Importar para" value={target} onChange={retarget} options={[...accounts.map((a) => ({ value: `acc:${a.id}`, label: a.name, icon: 'wallet' })), ...cards.map((k) => ({ value: `card:${k.id}`, label: k.name, sub: `final ${k.last4}`, icon: 'credit-card' }))]} />
          </Group>
          {preview.rows.length ? (
            <Group title="Prévia">
              {preview.rows.slice(0, SHOWN).map(({ transaction: t }, i) => (
                <View key={i} style={{ opacity: repeats[i] ? 0.55 : 1 }}>
                  <Row
                    first={i === 0}
                    leading={<CategoryTile categoryId={t.categoryId} transaction={t} size={36} />}
                    title={t.merchant || t.description}
                    sub={`${formatDate(t.date, 'curta').slice(0, 5)} · ${repeats[i] ? 'já registrada' : (categories.find((x) => x.id === t.categoryId)?.name ?? 'Transferência')}`}
                    trailing={<Txt variant="callout" tabular tone={t.type === 'receita' ? 'positive' : 'primary'} style={{ fontFamily: font.semibold }}>{t.type === 'receita' ? '+' : '-'}{money(t.amount)}</Txt>}
                  />
                </View>
              ))}
              {preview.rows.length > SHOWN ? <Txt variant="sub" tone="secondary" align="center" style={{ padding: space.lg }}>e mais {preview.rows.length - SHOWN}</Txt> : null}
            </Group>
          ) : <EmptyState compact icon="file-text" title="Nada para importar" body="Não encontramos movimentações neste arquivo." />}
        </>
      )}
    </Screen>
  );
}
