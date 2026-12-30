import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spot } from '@/ui/tour/Spot';

import { accountName, formatDate, useCategory, useFinance, useTransactionFlags } from '@/core';
import { EmptyState, InlineError, Notice, Tag } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { confirm, errorMessage, toast } from '@/ui/components/Feedback';
import { CategoryTile } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { pickReceipt, receiptHere, receiptUri, RECEIPTS_AVAILABLE } from '@/ui/attachments';
import { RecategorizeSheet } from '@/ui/domain/CategoryPicker';
import { METHOD, RECURRENCE } from '@/ui/domain/format';
import { fixedCategory, linkedTo } from '@/ui/domain/linked';
import { askRemoval } from '@/ui/domain/removal';
import { useAuthor, useViewOnly } from '@/ui/domain/Spaces';
import { FLAG, TYPE_LABEL } from '@/ui/domain/TransactionRow';
import { Money } from '@/ui/money';
import { radius, space, useTheme } from '@/ui/theme';

const SOURCE = { manual: 'Registrada por você', arquivo: 'Importada de arquivo', openfinance: 'Conexão Open Finance' } as const;

export default function Detalhe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const t = useFinance((s) => s.transactions.find((x) => x.id === id));
  const accounts = useFinance((s) => s.accounts);
  const cards = useFinance((s) => s.cards);
  const update = useFinance((s) => s.updateTransaction);
  const remove = useFinance((s) => s.removeTransaction);
  const { name: category } = useCategory(t?.categoryId ?? '');
  const flags = useTransactionFlags()[id] ?? [];
  const author = useAuthor(id);
  const viewOnly = useViewOnly();
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!t) {
    return (
      <Screen title="Movimentação">
        <EmptyState icon="receipt-text" title="Movimentação não encontrada" body="Ela pode ter sido excluída." action="Voltar" onAction={goBack} />
      </Screen>
    );
  }

  const linked = linkedTo(t);
  const fixed = fixedCategory(t);
  const transfer = t.type === 'transferencia';
  const account = accountName(accounts, t.accountId);
  const card = cards.find((a) => a.id === t.cardId);
  const to = accountName(accounts, t.toAccountId);

  const attach = async (from: 'camera' | 'galeria') => {
    setError(null);
    try {
      const uri = await pickReceipt(from);
      if (uri) {
        update(t.id, { attachmentUri: uri });
        toast('Comprovante anexado');
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const erase = async () => {
    const answer = await askRemoval(t);
    if (!answer) return;
    try {
      remove(t.id, { wholeInstallmentGroup: answer.whole });
      toast('Movimentação excluída');
      goBack();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Screen title={TYPE_LABEL[t.type]} right={viewOnly ? undefined : <IconButton icon="pencil" label="Editar" onPress={() => router.push({ pathname: '/nova/transacao', params: { id: t.id } })} />}>
      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.md }}>
        <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(15).stiffness(190)}>
          <CategoryTile categoryId={t.categoryId} transaction={t} size={104} />
        </Animated.View>
        <Txt variant="headline" align="center" style={{ marginTop: space.md }}>{t.merchant || t.description}</Txt>
        <Money value={t.amount} prefix={t.type === 'receita' ? '+' : transfer ? '' : '-'} variant="hero" align="center" color={t.type === 'receita' ? c.positive : undefined} style={{ alignSelf: 'stretch' }} />
        <Txt variant="callout" tone="secondary" align="center">{formatDate(t.date, 'longa')}{t.time ? `, ${t.time}` : ''}</Txt>
        {flags.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, marginTop: space.xs }}>
            {flags.map((f) => <Tag key={f} label={FLAG[f].label} icon={FLAG[f].icon} tone={FLAG[f].tone} />)}
          </View>
        ) : null}
      </View>

      <InlineError message={error} />
      {flags.includes('duplicada') ? <Notice icon="copy" tone="warning">Há outra movimentação com o mesmo valor, data e nome. Se for repetida, exclua uma delas.</Notice> : null}
      {linked ? <Notice icon="link">{linked === 'fatura' ? 'Este pagamento quitou uma fatura.' : linked === 'dívida' ? 'Este pagamento abateu uma dívida.' : 'Este aporte entrou em um investimento.'} Para mudar o valor, exclua e registre de novo: tudo volta ao que era.</Notice> : null}

      <Spot id="transacao.detalhes">
      <Group>
        {transfer ? null : (
          <Row first title="Categoria" value={category} chevron={!fixed && !viewOnly} onPress={fixed || viewOnly ? undefined : () => setEditing(true)} a11y={`Categoria: ${category}${fixed || viewOnly ? '' : '. Mudar'}`} />
        )}
        {card ? <Row title="Cartão" value={card.name} href={`/cartoes/${card.id}`} /> : account ? <Row first={transfer} title={transfer ? 'De' : 'Conta'} value={account} /> : null}
        {to ? <Row first={!account && !card} title="Para" value={to} /> : null}
        <Row title="Forma" value={METHOD[t.method]} />
        {t.installment ? <Row title="Parcela" value={`${t.installment.number} de ${t.installment.total}`} /> : null}
        {t.recurrence !== 'nenhuma' ? <Row title="Repetição" value={RECURRENCE[t.recurrence]} /> : null}
        {t.merchant && t.description !== t.merchant ? <Row title="No extrato" value={t.description} /> : null}
        {t.notes ? <Row title="Observação" sub={t.notes} /> : null}
        {author ? <Row title="Registrada por" value={author} /> : null}
        <Row title="Origem" value={author && t.source === 'manual' ? 'Lançamento no app' : SOURCE[t.source]} />
      </Group>
      </Spot>

      <Card style={{ gap: space.md }}>
        <Txt variant="headline" accessibilityRole="header">Comprovante</Txt>
        {t.attachmentUri && !receiptHere(t.attachmentUri) ? (
          <Txt variant="callout" tone="secondary">A foto está no aparelho em que foi anexada. Os comprovantes não são sincronizados.</Txt>
        ) : t.attachmentUri ? (
          <>
            <Press accessibilityLabel="Ampliar comprovante" onPress={() => setViewing(true)}>
              <Image source={t.attachmentUri ? { uri: receiptUri(t.attachmentUri) } : null} accessibilityLabel="Comprovante anexado" contentFit="cover" style={{ width: '100%', height: 220, borderRadius: radius.lg, backgroundColor: c.fill }} />
            </Press>
            {viewOnly ? null : <Button small kind="plain" label="Remover comprovante" onPress={async () => { if (await confirm({ title: 'Remover comprovante?', confirmLabel: 'Remover', destructive: true })) update(t.id, { attachmentUri: undefined }); }} />}
          </>
        ) : viewOnly ? (
          <Txt variant="callout" tone="secondary">Nenhum comprovante anexado.</Txt>
        ) : !RECEIPTS_AVAILABLE ? (
          <Txt variant="callout" tone="secondary">No celular, você guarda aqui a foto do recibo ou da nota.</Txt>
        ) : (
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Button small style={{ flex: 1, minHeight: 44 }} kind="secondary" icon="image" label="Galeria" onPress={() => attach('galeria')} />
            <Button small style={{ flex: 1, minHeight: 44 }} kind="secondary" icon="camera" label="Câmera" onPress={() => attach('camera')} />
          </View>
        )}
      </Card>

      {viewOnly ? null : <Button kind="danger" icon="trash-2" label="Excluir movimentação" onPress={erase} />}

      <RecategorizeSheet transaction={editing ? t : null} onClose={() => setEditing(false)} />
      <Modal visible={viewing} transparent animationType="fade" onRequestClose={() => setViewing(false)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar comprovante" onPress={() => setViewing(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <Image source={t.attachmentUri ? { uri: receiptUri(t.attachmentUri) } : null} contentFit="contain" style={{ flex: 1 }} />
        </Pressable>
      </Modal>
    </Screen>
  );
}
