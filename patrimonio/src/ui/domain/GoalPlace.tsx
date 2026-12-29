import { useState } from 'react';
import { View } from 'react-native';

import {
  ASSET_CLASS_LABELS, comparePlaces, formatDate, formatPct, goalProgress, institutionById, INSTITUTIONS, liveInvestments, longCdi, parseYield, useFinance, useToday,
  type AssetClass, type Goal, type GoalPlace, type GoalProgress,
} from '@/core';

import { Notice } from '../components/Bits';
import { Button } from '../components/Button';
import { Card, Group } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { SelectField, TextField } from '../components/Form';
import { Row } from '../components/Rows';
import { Sheet } from '../components/Sheet';
import { Slider } from '../components/Slider';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { useMoney } from '../money';
import { space } from '../theme';
import { Spot } from '../tour/Spot';
import { BankBadge } from './Bank';
import { options, signedPct } from './format';
import { Pair, perYear, Verdict } from './GoalParts';

export interface PlaceChoice { place?: GoalPlace; /** Só quando a pessoa escolheu. */ yieldRate?: number; investmentId?: string }

const VARIABLE: AssetClass[] = ['acoes', 'etf', 'fii', 'cripto'];
const treasury = (rate = '') => (/selic|cdi/i.test(rate) ? 'Tesouro Selic' : /ipca/i.test(rate) ? 'Tesouro IPCA+' : 'Tesouro Prefixado');

/** "CDB, 105% do CDI", "Tesouro Selic", "Tesouro IPCA+ 6%". */
export function placeName({ assetClass: c, rateLabel }: GoalPlace): string {
  const rate = rateLabel?.trim();
  if (c === 'tesouro' && rate) return /ipca/i.test(rate) ? `Tesouro ${rate.replace(/ipca\s*\+/i, 'IPCA+')}` : /^selic$/i.test(rate) ? 'Tesouro Selic' : `${treasury(rate)}, ${rate}`;
  const name = c === 'lci_lca' ? 'LCI ou LCA' : ASSET_CLASS_LABELS[c];
  return rate && c !== 'poupanca' ? `${name}, ${rate}` : name;
}

/** O que a taxa sozinha não conta: garantia, prazo para sacar e oscilação. */
function advice({ assetClass: c, rateLabel = '' }: GoalPlace, goal: Goal, monthsLeft: number): { text: string; warn?: boolean } {
  if (VARIABLE.includes(c)) return { warn: true, text: 'Sobe e desce: pode valer menos justo na data da meta. Para prazos curtos, prefira renda fixa.' };
  if (c === 'poupanca') return { text: 'É isenta de imposto e tem FGC, mas só rende no dia do aniversário de cada depósito.' };
  if (c === 'fundos') return { text: 'Não tem FGC. Informe a taxa já descontada da administração do fundo.' };
  if (c === 'lci_lca') {
    const early = goal.kind === 'reserva' || monthsLeft < 6;
    return { warn: early, text: early ? 'O dinheiro fica preso por pelo menos 6 meses. Para esta meta, prefira algo com resgate diário, como Tesouro Selic ou CDB com liquidez diária.' : 'Tem FGC e fica preso por pelo menos 6 meses. O imposto de 5% dos títulos emitidos a partir de 2027 já está na conta.' };
  }
  if (c === 'tesouro') {
    if (/selic|cdi/i.test(rateLabel)) return { text: 'Garantido pelo governo e pode ser resgatado em qualquer dia útil. A taxa de 0,2% ao ano da B3 já está na conta.' };
    return goal.kind === 'reserva' ? { warn: true, text: 'Antes do vencimento, o preço oscila e você pode sacar menos do que pôs. Para reserva, prefira o Tesouro Selic.' }
      : { text: 'A taxa só é garantida no vencimento. Escolha um título que vença perto do prazo da meta, porque antes disso o preço oscila.' };
  }
  return { text: `Tem FGC, até R$ 250 mil por CPF em cada banco. ${goal.kind === 'reserva' ? 'Para reserva, escolha um com liquidez diária.' : 'Confira se vence antes do prazo da meta.'}` };
}

/** Na meta: onde o dinheiro está e quanto rende de verdade. */
export function GoalPlaceGroup({ g }: { g: GoalProgress }) {
  const update = useFinance((s) => s.updateGoal);
  const [open, setOpen] = useState(false);
  const p = g.projection;
  const { place } = p.plan;
  const save = (c: PlaceChoice) => {
    try {
      update(g.goal.id, { plan: { ...g.goal.plan, place: c.place, yieldRate: c.yieldRate }, investmentId: c.investmentId, ...(g.investment && !c.investmentId ? { saved: g.goal.saved } : {}) });
      haptic.success();
      toast('Projeção atualizada');
      setOpen(false);
    } catch (e) {
      toast(errorMessage(e));
    }
  };
  const bank = place?.institutionId;
  return (
    <>
      <Spot id="meta.lugar">
      <Group title="Onde o dinheiro fica" footer={place ? undefined : `Sem escolher, a conta usa ${perYear(p.plan.yieldRate)}.`}>
        {place ? (
          <>
            <Row
              first
              leading={bank ? <BankBadge institutionId={bank} size={36} /> : undefined} icon={bank ? undefined : 'landmark'}
              title={g.investment?.name ?? placeName(place)}
              sub={[g.investment ? placeName(place) : null, bank ? institutionById(bank).name : null].filter(Boolean).join(' · ') || 'Toque para comparar ou trocar'}
              chevron onPress={() => setOpen(true)} a11y={`Onde guardar: ${placeName(place)}. Trocar`}
            />
            <Row title="Rende em média" sub={p.priced ? 'Por ano até o prazo, já sem imposto' : 'Por ano, a hipótese que você escolheu'} value={formatPct(p.netRate)} />
            <Row title={p.realRate < 0 ? 'Abaixo da inflação' : 'Acima da inflação'} sub="O quanto você ganha de verdade por ano" value={signedPct(p.realRate)} />
          </>
        ) : <Row first icon="landmark" title="Escolher onde guardar" sub="Compare CDB, Tesouro, LCI e poupança no seu prazo" chevron onPress={() => setOpen(true)} />}
      </Group>
      </Spot>
      <GoalPlaceSheet visible={open} onClose={() => setOpen(false)} goal={g.goal} onPick={save} />
    </>
  );
}

const readable = (x?: GoalPlace) => !x || VARIABLE.includes(x.assetClass) || !x.rateLabel?.trim() || parseYield(x.rateLabel, x.assetClass) !== null;

/** `goal` já com o valor de hoje do investimento ligado. */
export function GoalPlaceSheet({ visible, onClose, goal, onPick }: { visible: boolean; onClose: () => void; goal: Goal; onPick: (c: PlaceChoice) => void }) {
  const linked = useFinance((s) => s.investments.some((i) => i.id === goal.investmentId));
  // Nulo até a pessoa mexer: aberto de novo, parte do que está salvo.
  const [edit, setEdit] = useState<PlaceChoice | null>(null);
  const now = edit ?? { place: goal.plan?.place, yieldRate: goal.plan?.yieldRate, investmentId: linked ? goal.investmentId : undefined };
  const done = (c: PlaceChoice) => { setEdit(null); onPick(c); };
  return (
    <Sheet
      visible={visible} onClose={() => { setEdit(null); onClose(); }} title="Onde guardar"
      footer={<Button label="Guardar aqui" disabled={!now.investmentId && (!now.place || !readable(now.place))} onPress={() => done({ ...now, place: now.place && { ...now.place, rateLabel: now.place.rateLabel?.trim() || undefined } })} />}>
      {visible ? <PlaceForm goal={goal} now={now} onChange={setEdit} onClear={goal.investmentId || goal.plan?.place ? () => done({}) : undefined} /> : <View style={{ height: 420 }} />}
    </Sheet>
  );
}

function PlaceForm({ goal, now, onChange, onClear }: { goal: Goal; now: PlaceChoice; onChange: (c: PlaceChoice) => void; onClear?: () => void }) {
  const today = useToday();
  const { money } = useMoney();
  const rates = useFinance((s) => s.rates);
  const investments = useFinance((s) => s.investments);
  const goals = useFinance((s) => s.goals);
  const market = { rates, investments };
  const plan = goal.plan;
  const { place, yieldRate, investmentId: link } = now;
  const own = liveInvestments(investments, rates, today).filter((i) => i.currentValue > 0 && !goals.some((g) => g.id !== goal.id && g.investmentId === i.id));
  const draft = goalProgress({ ...goal, investmentId: link, plan: { ...plan, place, yieldRate } }, today, market);
  const p = draft.projection;
  const list = comparePlaces({ ...goal, plan: { ...plan, place, yieldRate } }, today, market);
  const running = goal.target > 0 && draft.monthsLeft > 0;
  const current = p.plan.place;
  const index = current ? parseYield(current.rateLabel, current.assetClass)?.index : undefined;
  const note = current ? advice(current, goal, draft.monthsLeft) : null;
  const set = (patch: Partial<GoalPlace>) => onChange({ yieldRate, place: { assetClass: 'cdb', ...place, ...patch } });
  const hasRate = place && !VARIABLE.includes(place.assetClass) && place.assetClass !== 'poupanca';
  return (
    <View style={{ gap: space.xl }}>
      {running ? <Card style={{ gap: space.md }}><Pair g={draft} /><View style={{ flexDirection: 'row' }}><Verdict g={draft} /></View></Card> : null}

      <Group title={running ? 'Quanto cada um junta até o prazo' : 'Quanto cada um rende'} footer="Já sem imposto. As taxas são exemplos: troque abaixo pela que o seu banco oferece. Isto é uma conta, não uma recomendação.">
        {list.map((x, i) => {
          const picked = !link && place?.assetClass === x.place.assetClass && (place.rateLabel ?? '') === (x.place.rateLabel ?? '');
          const net = perYear(Math.round(x.progress.projection.netRate * 1000) / 1000);
          return (
            <Row
              key={placeName(x.place)} first={i === 0} selected={picked} title={placeName(x.place)}
              sub={`Rende ${net}${running && x.progress.requiredMonthly > 0 ? `\nPrecisa de ${money(x.progress.requiredMonthly)} por mês` : ''}`}
              value={running ? money(x.progress.projection.balance, { compact: true }) : undefined}
              onPress={() => { haptic.select(); onChange({ yieldRate, place: { ...x.place, institutionId: place?.institutionId } }); }}
            />
          );
        })}
      </Group>

      {own.length ? (
        <Group title="Ou use um investimento que você já tem" footer="O acumulado da meta passa a ser o valor de hoje dele, e os aportes entram nos dois.">
          {own.map((i, k) => (
            <Row key={i.id} first={k === 0} leading={<BankBadge institutionId={i.institutionId} size={36} />} title={i.name} sub={i.rateLabel ?? ASSET_CLASS_LABELS[i.assetClass]} value={money(i.currentValue, { compact: true })} selected={link === i.id} onPress={() => { haptic.select(); onChange({ ...now, investmentId: link === i.id ? undefined : i.id }); }} />
          ))}
        </Group>
      ) : null}

      {link ? null : (
        <Group title="Do seu jeito">
          <SelectField first label="Tipo" value={place?.assetClass} onChange={(v) => set({ assetClass: v as AssetClass, rateLabel: undefined })} options={options(ASSET_CLASS_LABELS)} />
          {hasRate ? <TextField label="Taxa" value={place.rateLabel ?? ''} onChange={(rateLabel) => set({ rateLabel })} placeholder="Ex.: 105% do CDI" maxLength={40} returnKeyType="done" /> : null}
          {place ? <SelectField label="Banco ou corretora" value={place.institutionId} placeholder="Opcional" onChange={(institutionId) => set({ institutionId })} options={INSTITUTIONS.map((x) => ({ value: x.id, label: x.name }))} /> : null}
        </Group>
      )}
      {!link && !readable(place) ? <Txt variant="caption" tone="negative" align="center">Não entendi essa taxa. Escreva como “105% do CDI”, “IPCA + 6%” ou “13% ao ano”.</Txt> : null}
      {current && !index ? <Slider label="Rendimento, já sem impostos" value={p.plan.yieldRate} onChange={(v) => onChange({ ...now, yieldRate: v })} min={0} max={0.2} step={0.0025} format={perYear} /> : null}
      {index === 'cdi' ? <Txt variant="caption" tone="secondary">O CDI está em {perYear(rates.cdiYear)}. A conta considera que ele chega a {perYear(Math.round(longCdi(p.plan, rates, today) * 1000) / 1000)} em dois anos{plan?.cdiLong === undefined ? `, a previsão do mercado reunida pelo Banco Central em ${formatDate(rates.focus.asOf, 'curta')}` : ', como você escolheu'}.</Txt> : null}
      {note ? <Notice tone={note.warn ? 'warning' : 'secondary'} icon={note.warn ? 'triangle-alert' : 'shield-check'}>{note.text}</Notice> : null}
      {onClear ? <Button kind="secondary" label="Não definir um lugar" onPress={onClear} /> : null}
    </View>
  );
}
