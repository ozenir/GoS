import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  emptyAnswers, flushStorage, missing, PLAN_GROUPS, type PlanAnswers, type PlanGroup, planResult, type PlanState, type PlanStep, planSteps, type PlanStyle, recommended, refreshTreasury, RESULT_STEPS, startAnswers, STYLE_NAMES, useFinance, useToday,
} from '@/core';

import { EmptyState, InlineError } from '../components/Bits';
import { Button, IconButton } from '../components/Button';
import { Card, Group } from '../components/Card';
import { confirm, errorMessage, toast } from '../components/Feedback';
import { Glow } from '../components/Glow';
import { Row } from '../components/Rows';
import { FieldArrows, goBack, KeyboardClose } from '../components/Screen';
import { Txt } from '../components/Txt';
import { useOpenSpace } from '../domain/Spaces';
import { haptic } from '../haptics';
import { KeyboardForm, useKeyboardHeight } from '../keyboard';
import { font, GUTTER, space, useTheme } from '../theme';
import { Hint } from '../tour/Hint';
import { Balloon } from './Balloon';
import { copyOf } from './copy';
import { Question } from './questions';
import { ConfirmView, DiagnosisView, ProposalsView } from './results';

type At = 'inicio' | PlanStep | 'pronto';
const leave = () => (router.canGoBack() ? goBack() : router.replace('/'));

/** A conversa do Patrick que vira orçamento: perguntas, retrato, três propostas e o que será criado. */
export function PlanFlow() {
  const shared = useOpenSpace();
  if (!shared) return <Flow />;
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: GUTTER }}>
      <EmptyState icon="lock" title="O plano é só seu" body={`Ele usa a sua renda e as suas dívidas, que não aparecem em ${shared.name}. Volte para o Pessoal em Configurações, Modo da conta.`} action="Voltar" onAction={leave} />
    </View>
  );
}

function Flow() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const plan = useFinance((s) => s.profile.plan);
  const name = useFinance((s) => s.profile.name).trim().split(/\s+/)[0];
  const savePlan = useFinance((s) => s.savePlan);
  const applyPlan = useFinance((s) => s.applyPlan);
  const hasAccounts = useFinance((s) => s.accounts.some((x) => !x.archived));
  // O começo é decidido ao abrir: o que muda durante a conversa não a reinicia.
  const [before] = useState<PlanState | undefined>(plan);
  const [a, setA] = useState<PlanAnswers>(() => startAnswers(useFinance.getState(), plan, today));
  const [at, setAt] = useState<At>('inicio');
  const [style, setStyle] = useState<PlanStyle | null>(null);
  const [groups, setGroups] = useState<ReadonlySet<PlanGroup>>(() => new Set(PLAN_GROUPS));
  const [error, setError] = useState<string | null>(null);

  const steps = planSteps(a, hasAccounts);
  const asked = steps.filter((s) => !RESULT_STEPS.includes(s));
  const index = at === 'inicio' ? -1 : at === 'pronto' ? steps.length : steps.indexOf(at);
  const resume = before?.status === 'andamento' && before.step !== steps[0] ? (before.step as PlanStep) : null;
  const chosen = style ?? recommended(a, useFinance.getState()).style;

  // Abrir já conta como oferecido; assim o app não insiste a cada volta ao Início.
  useEffect(() => { if (!before) savePlan({}); }, [before, savePlan]);

  // As taxas chegam enquanto a pessoa responde; no fim já dá para comparar investimentos.
  useEffect(() => { void refreshTreasury(); }, []);

  const set = (p: Partial<PlanAnswers>) => { setError(null); setA((x) => ({ ...x, ...p })); };
  const keep = (step: string, answers = a) => savePlan({ status: 'andamento', step, answers });
  const go = (to: At) => {
    setError(null);
    setAt(to);
    if (to !== 'inicio' && to !== 'pronto') keep(to);
  };
  const back = () => { haptic.select(); if (index > 0) go(steps[index - 1]); else if (index === 0) { keep(steps[0]); setAt('inicio'); } else close(); };
  const next = async () => {
    if (at === 'inicio') { go(resume && steps.includes(resume) ? resume : steps[0]); return; }
    if (at === 'pronto') { router.dismissTo('/'); return; }
    const lack = missing(at, a);
    if (lack) { haptic.warning(); setError(lack); return; }
    haptic.select();
    if (at !== 'confirmar') { go(steps[index + 1]); return; }
    try {
      keep(at);
      applyPlan(chosen, [...groups]);
      await flushStorage();
      haptic.success();
      setAt('pronto');
    } catch (e) { setError(errorMessage(e)); }
  };
  const close = () => {
    if (at === 'inicio') { if (!before || before.status !== 'pronto') savePlan({ status: resume ? 'andamento' : 'depois' }); } else if (at !== 'pronto') { keep(at); toast('Suas respostas ficaram guardadas'); }
    leave();
  };

  const act = useRef({ back, close });
  useEffect(() => { act.current = { back, close }; });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { act.current.back(); return true; });
    return () => sub.remove();
  }, []);

  const keyboard = useKeyboardHeight();
  const rest = Math.max(insets.bottom, space.lg) - space.sm;
  const [footer, setFooter] = useState(0);
  const stick = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.get() - rest) }] }));

  const changes = useMemo(() => {
    if (at !== 'confirmar') return [];
    let n = 0;
    return planResult(useFinance.getState(), a, chosen, new Set(PLAN_GROUPS), before?.refs ?? {}, today, () => `previa-${++n}`).changes;
  }, [at, a, chosen, before, today]);

  const isStep = at !== 'inicio' && at !== 'pronto';
  const result = isStep && RESULT_STEPS.includes(at);
  const copy = isStep ? copyOf(at, a) : null;
  const caption = copy ? (result ? copy.chapter : `${copy.chapter} · ${asked.indexOf(at as PlanStep) + 1} de ${asked.length}`) : '';
  const again = before?.status === 'pronto';
  const label = at === 'inicio' ? (resume ? 'Continuar' : again ? 'Refazer meu plano' : 'Vamos lá')
    : at === 'pronto' ? 'Ver meu app' : at === 'diagnostico' ? 'Ver minhas propostas' : at === 'propostas' ? `Quero o ${STYLE_NAMES[chosen]}` : at === 'confirmar' ? 'Criar meu plano' : asked[asked.length - 1] === at ? 'Ver meu retrato' : 'Continuar';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + space.md, paddingHorizontal: GUTTER, paddingBottom: space.sm }}>
        <IconButton icon="x" label={at === 'pronto' ? 'Fechar' : 'Fechar e guardar as respostas'} onPress={close} />
        <Txt variant="headline" align="center" style={{ flex: 1 }}>Meu plano</Txt>
        <View style={{ width: 44 }} />
      </View>
      {/* A chave troca a página inteira: cada pergunta começa no alto, com o Patrick entrando de novo. */}
      <KeyboardForm key={at} bottomOffset={footer + space.xl} contentContainerStyle={{ alignItems: 'center', paddingBottom: space.xxxl }}>
        <View style={{ width: '100%', maxWidth: 560, paddingHorizontal: GUTTER, paddingTop: space.sm, gap: space.lg }}>
          {at === 'inicio' ? <Welcome name={name} resume={!!resume} again={again} onReset={async () => { if (!(await confirm({ title: 'Começar do zero?', message: 'As respostas que você já deu nesta conversa serão apagadas. O que está no app não muda.', confirmLabel: 'Começar do zero', destructive: true }))) return; setA(startAnswers(useFinance.getState(), before && { ...before, step: 'casa', answers: emptyAnswers() }, today)); go(steps[0]); }} /> : null}
          {at === 'pronto' ? <Done style={chosen} name={name} /> : null}
          {copy && !result ? <Balloon pose={copy.pose} caption={caption} title={copy.title} body={copy.body}>{copy.why ? <Hint solid icon="lightbulb" label="Por que pergunto" text={copy.why} /> : null}</Balloon> : null}
          {isStep && !result ? <Question step={at} a={a} set={set} /> : null}
          {at === 'diagnostico' ? <DiagnosisView a={a} caption={caption} /> : null}
          {at === 'propostas' ? <ProposalsView a={a} style={chosen} onStyle={setStyle} set={set} caption={caption} /> : null}
          {at === 'confirmar' && copy ? (
            <>
              <Balloon pose={copy.pose} caption={`Plano ${STYLE_NAMES[chosen]}`} title={copy.title} body={copy.body} />
              <ConfirmView changes={changes} on={groups} onToggle={(g) => setGroups((x) => { const y = new Set(x); if (!y.delete(g)) y.add(g); return y; })} />
            </>
          ) : null}
        </View>
      </KeyboardForm>
      <Animated.View onLayout={(e) => setFooter(Math.round(e.nativeEvent.layout.height - rest))} style={[{ alignItems: 'center', backgroundColor: c.bg, paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.lg) }, stick]}>
        <View style={{ width: '100%', maxWidth: 560, gap: space.md }}>
          <InlineError message={error} />
          {isStep ? (
            <View accessible accessibilityLabel={result ? 'Perguntas concluídas' : `Pergunta ${asked.indexOf(at) + 1} de ${asked.length}`} style={{ flexDirection: 'row', gap: 3 }}>
              {steps.map((s, i) => <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= index ? c.accent : c.glassTrack }} />)}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <FieldArrows />
            {at === 'pronto' ? null : <Button kind="secondary" label={at === 'inicio' ? 'Agora não' : 'Voltar'} onPress={back} style={{ flex: 1, paddingHorizontal: space.md }} />}
            <Button label={label} onPress={() => void next()} disabled={at === 'confirmar' && !groups.size} style={{ flex: 1.6, paddingHorizontal: space.md }} />
            <KeyboardClose />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function Welcome({ name, resume, again, onReset }: { name: string; resume: boolean; again: boolean; onReset: () => void }) {
  const { cat } = useTheme();
  const hi = name ? `, ${name}` : '';
  return (
    <>
      <Balloon pose="aceno" title={resume ? `Que bom que voltou${hi}!` : again ? 'Vamos rever o seu plano?' : `Oi${hi}! Eu sou o Patrick`}
        body={resume ? 'Guardei tudo o que você contou. A gente segue **do ponto em que parou**.'
          : again ? 'A vida muda, e o plano acompanha. Já trouxe **o que está no app hoje**: confira, ajuste e escolha de novo.'
            : 'Antes de preencher qualquer coisa, me deixa **conhecer você**. São perguntas rápidas, com exemplos, e no fim eu entrego **três orçamentos prontos** para a sua vida.'} />
      {resume ? <Button kind="plain" label="Começar do zero" onPress={onReset} /> : (
        <Group>
          <Row first icon="clock" iconColor={cat(0)} title="Uns oito minutos" sub="Dá para parar e continuar depois" />
          <Row icon="sparkles" iconColor={cat(5)} title="Não sabe um valor?" sub="Eu sugiro uma estimativa e aviso que é estimativa" />
          <Row icon="lock" iconColor={cat(4)} title="Só você vê" sub="Suas respostas não aparecem para quem divide o app com você" />
        </Group>
      )}
      {resume || again ? null : <Txt variant="caption" tone="secondary" align="center">Prefere cadastrar sozinho? Toque em Agora não. O plano fica esperando comigo, em Mais.</Txt>}
    </>
  );
}

function Done({ style, name }: { style: PlanStyle; name: string }) {
  const { cat } = useTheme();
  return (
    <>
      <Balloon pose="risada" title={name ? `Prontinho, ${name}!` : 'Prontinho!'} body={`Seu plano **${STYLE_NAMES[style]}** já está no app. Agora é viver um mês com ele. O que não servir, a gente **ajusta juntos**.`} />
      <Txt variant="headline" style={{ fontFamily: font.bold }}>Três passos para dar certo</Txt>
      <Group>
        <Row first icon="plus" iconColor={cat(0)} title="Registre cada gasto" sub="Leva dez segundos e mostra quanto ainda cabe no limite" />
        <Row icon="calendar-days" iconColor={cat(4)} title="Separe o futuro no dia do pagamento" sub="Quem guarda primeiro não depende de sobrar" />
        <Row icon="refresh-cw" iconColor={cat(5)} title="Refaça o plano em 30 dias" sub="Com seus gastos reais no lugar das estimativas. Em Mais, toque em mim" />
      </Group>
    </>
  );
}
