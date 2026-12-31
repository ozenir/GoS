import { View } from 'react-native';
import { router } from 'expo-router';

import { formatDate, STYLE_NAMES, useFinance } from '@/core';

import { Card } from '../components/Card';
import { Icon, type IconName } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { useOpenSpace } from '../domain/Spaces';
import { radius, space, useLayout, useTheme } from '../theme';
import { CHAPTERS } from '../tour/chapters';
import { Mascot } from '../tour/Mascot';

/** O plano é da pessoa: em um espaço compartilhado não aparece. */
function usePlan(): { title: string; sub: string; short: string } | null {
  const shared = useOpenSpace();
  const plan = useFinance((s) => s.profile.plan);
  if (shared) return null;
  if (plan?.status === 'andamento' && plan.step !== 'casa') return { title: 'Continuar meu plano', sub: 'Suas respostas estão guardadas', short: 'Continue de onde parou' };
  if (plan?.status === 'pronto' && plan.style && plan.doneAt) return { title: 'Meu plano', sub: `${STYLE_NAMES[plan.style]}, feito em ${formatDate(plan.doneAt)}. Refaça quando a vida mudar`, short: `${STYLE_NAMES[plan.style]}, desde ${formatDate(plan.doneAt).slice(0, 5)}` };
  return { title: 'Montar meu plano', sub: 'O Patrick faz perguntas e entrega três orçamentos prontos', short: 'Três orçamentos prontos para você' };
}

/** Convite do Início para montar ou continuar o plano. */
export function PlanCard() {
  const { c } = useTheme();
  const plan = usePlan();
  if (!plan) return null;
  return (
    <Press accessibilityRole="link" accessibilityLabel={`${plan.title}. ${plan.sub}`} to={0.985} onPress={() => router.push('/plano')}>
      <Card padded={false} style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: c.accentSoft }}>
        <View style={{ flex: 1, alignSelf: 'center', gap: 4, padding: space.xl, paddingRight: space.sm }}>
          <Txt variant="headline">{plan.title}</Txt>
          <Txt variant="sub" tone="secondary">{plan.sub}</Txt>
        </View>
        <Mascot pose="legal" scale={0.27} />
      </Card>
    </Press>
  );
}

/** O que mais o Patrick faz, dentro da conversa com ele. */
export function PatrickMenu() {
  const { c, cat } = useTheme();
  const { bigText } = useLayout();
  const plan = usePlan();
  const learned = useFinance((s) => s.settings.tutorial?.length ?? 0);
  const items: { title: string; sub: string; icon: IconName; color: string; href: '/plano' | '/tutorial' }[] = [
    ...(plan ? [{ title: plan.title, sub: plan.short, icon: 'target' as const, color: cat(0), href: '/plano' as const }] : []),
    { title: 'Tutorial', sub: learned === 0 ? 'Conheça cada parte do app' : learned < CHAPTERS.length ? `${learned} de ${CHAPTERS.length} capítulos` : 'Reveja quando quiser', icon: 'book-open', color: cat(2), href: '/tutorial' },
  ];
  return (
    <View style={{ flexDirection: bigText ? 'column' : 'row', gap: space.md }}>
      {items.map((x) => (
        <Press key={x.href} accessibilityRole="link" accessibilityLabel={`${x.title}. ${x.sub}`} to={0.98} onPress={() => router.push(x.href)}
          style={{ ...(bigText ? null : { flex: 1 }), gap: space.md, padding: space.lg, backgroundColor: c.surface, borderRadius: radius.xl, borderCurve: 'continuous' }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: `${x.color}22` }}><Icon name={x.icon} size={22} color={x.color} strokeWidth={1.9} /></View>
          <View style={{ gap: 2 }}>
            <Txt variant="headline">{x.title}</Txt>
            <Txt variant="sub" tone="secondary">{x.sub}</Txt>
          </View>
        </Press>
      ))}
    </View>
  );
}
