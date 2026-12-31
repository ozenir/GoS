import { View } from 'react-native';
import { router } from 'expo-router';

import { formatMonth, formatPct, useCards, useCommitments } from '@/core';
import { EmptyState, ProgressBar, Tag } from '@/ui/components/Bits';
import { Card, MoreLink, SectionHeader } from '@/ui/components/Card';
import { Icon } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { CardStack, useCardLabel } from '@/ui/domain/CreditCard';
import { INVOICE } from '@/ui/domain/format';
import { Money, useMoney } from '@/ui/money';
import { font, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Cartoes() {
  const { c } = useTheme();
  const cards = useCards();
  const commitments = useCommitments(6);
  const label = useCardLabel();
  const { money, say, tint } = useMoney();

  if (!cards.length) {
    return (
      <Screen title="Cartões">
        <Spot id="cartoes.vazio"><EmptyState icon="credit-card" title="Nenhum cartão ainda" body="Cadastre um cartão para acompanhar limite, faturas e parcelas futuras." action="Adicionar cartão" onAction={() => router.push('/nova/cartao')} /></Spot>
      </Screen>
    );
  }
  const due = cards.reduce((s, x) => s + x.current.total, 0);
  const max = Math.max(1, ...commitments.map((x) => x.total));
  return (
    <Screen title="Cartões">
      <CardStack cards={cards} />
      <Card>
        <Txt variant="callout" tone="secondary">Soma das faturas atuais</Txt>
        <Money value={due} means="despesa" variant="title" />
      </Card>

      <Spot id="cartoes.limites" style={{ gap: space.md }}>
        <SectionHeader title="Limites" right={<MoreLink label="Adicionar" icon="plus" href="/nova/cartao" a11y="Adicionar cartão" />} />
        {cards.map((x) => {
          const st = INVOICE[x.current.status];
          const high = x.usedPct >= 0.8;
          return (
            <Press key={x.card.id} accessibilityLabel={`${label(x)}. ${formatPct(x.usedPct, 0)} do limite usado, disponível ${say(x.available)}`} to={0.985} onPress={() => router.push(`/cartoes/${x.card.id}`)}>
              <Card style={{ gap: space.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Txt variant="headline" style={{ flex: 1 }}>{x.card.name}</Txt>
                  <Tag label={`Fatura ${st.label.toLowerCase()}`} tone={st.tone} style={{ alignSelf: 'center' }} />
                  <Icon name="chevron-right" size={18} color={c.textTertiary} />
                </View>
                <ProgressBar value={x.usedPct} color={x.usedPct > 1 ? c.negative : high ? c.warning : c.accent} height={10} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                  <Txt variant="sub" tone="secondary">{money(x.used)} usados{high ? ', perto do limite' : ''}</Txt>
                  <Txt variant="sub" color={tint('uso', x.usedPct)} style={{ fontFamily: font.semibold }}>{money(x.available)} livres</Txt>
                </View>
              </Card>
            </Press>
          );
        })}
      </Spot>

      <Spot id="cartoes.parcelas">
      <Card style={{ gap: space.lg }}>
        <SectionHeader title="Parcelas já assumidas" sub="Quanto da renda dos próximos meses já tem destino" />
        {commitments.some((x) => x.total > 0) ? commitments.map((x) => (
          <View key={x.month} accessible accessibilityLabel={`${formatMonth(x.month, 'longo')}: ${say(x.total)}${x.incomePct !== null ? `, ${formatPct(x.incomePct, 0)} da renda` : ''}`} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <Txt variant="sub" tone="secondary">{formatMonth(x.month, 'curto')}</Txt>
              <Txt variant="sub" tabular><Txt variant="sub" color={tint('despesa', x.total)} style={{ fontFamily: font.semibold }}>{money(x.total)}</Txt>{x.incomePct !== null ? <Txt variant="sub" tone="secondary">{`  ${formatPct(x.incomePct, 0)} da renda`}</Txt> : null}</Txt>
            </View>
            {/* Barra cheia = toda a renda do mês; sem renda conhecida, compara os meses entre si. */}
            <ProgressBar value={x.incomePct ?? x.total / max} color={(x.incomePct ?? 0) > 0.3 ? c.negative : c.accent} />
          </View>
        )) : <Txt variant="callout" tone="secondary">Nenhuma parcela futura. Os próximos meses estão livres.</Txt>}
      </Card>
      </Spot>
    </Screen>
  );
}
