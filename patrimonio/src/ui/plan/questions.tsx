import { useState } from 'react';
import { View } from 'react-native';

import {
  categoryById, DEBT_NAMES, debtRate, fillEstimates, formatPct, goalNeed, HABITS, INSTITUTIONS, isOpenEnded, monthsToPay, planIncome, type PlanAnswers, type PlanDebt, type PlanDebtKind, type PlanGoal, type PlanStep,
  proposals, spendCategories, spentNow, STYLE_NAMES, toFuture, useFinance, useToday, varies, yearlyShare,
} from '@/core';

import { Button } from '../components/Button';
import { Card, Divider, Group } from '../components/Card';
import { confirm } from '../components/Feedback';
import { AmountInput, MoneyField, NumberField, parseIntSafe, parsePct, SelectField, TextField } from '../components/Form';
import { CategoryTile, iconOr } from '../components/Icon';
import { Press } from '../components/Press';
import { Slider } from '../components/Slider';
import { Txt } from '../components/Txt';
import { monthsText } from '../domain/format';
import { useMoney } from '../money';
import { font, space, useTheme } from '../theme';
import { Bars, type ChoiceOption, Choices, Crowd, Example, Meter, Stepper } from './visuals';

interface Props { a: PlanAnswers; set: (p: Partial<PlanAnswers>) => void }
const toggle = <T,>(list: readonly T[], x: T, max = 99): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x].slice(-max));
const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Dia ${i + 1}` }));
const uid = () => Math.random().toString(36).slice(2, 10);

export function Question({ step, ...p }: Props & { step: PlanStep }) {
  switch (step) {
    case 'casa': return <Home {...p} />;
    case 'moradia': return <Housing {...p} />;
    case 'locomocao': return <Moves {...p} />;
    case 'trabalho': return <Job {...p} />;
    case 'renda': return <Income {...p} />;
    case 'extra': return <Extra {...p} />;
    case 'conta': return <MainAccount {...p} />;
    case 'guardado': return <Saved {...p} />;
    case 'gastos_casa': case 'gastos_cuidado': case 'gastos_vida': return <Spending step={step} {...p} />;
    case 'ano': return <Yearly {...p} />;
    case 'dividas': return <Debts {...p} />;
    case 'metas': return <Goals {...p} />;
    case 'fim_do_mes': return <MonthEnd {...p} />;
    case 'escapa': return <Habits a={p.a} value={p.a.leaks} onPick={(c) => p.set({ leaks: toggle(p.a.leaks, c), keep: p.a.keep.filter((x) => x !== c) })} text="Um café de **R$ 12** por dia útil são **R$ 264** por mês. Não é proibido, só precisa ser escolha sua." />;
    case 'fica': return <Habits a={p.a} value={p.a.keep} onPick={(c) => p.set({ keep: toggle(p.a.keep, c, 3), leaks: p.a.leaks.filter((x) => x !== c) })} text="Quem protege o que ama, como **a academia ou o jantar de sexta**, mantém o orçamento por muito mais tempo." />;
    case 'ritmo': return <Pace {...p} />;
    default: return null;
  }
}

// ───────────── Sua vida ─────────────

function Home({ a, set }: Props) {
  const { cat } = useTheme();
  const people = [...Array.from({ length: a.adults }, () => ({ icon: 'users' as const, color: cat(0) })), ...Array.from({ length: a.kids }, () => ({ icon: 'baby' as const, color: cat(1) })), ...Array.from({ length: a.pets }, () => ({ icon: 'paw-print' as const, color: cat(4) }))];
  const n = a.adults + a.kids;
  return (
    <>
      <Group>
        <Stepper first label="Adultos" sub="Contando você" icon="users" value={a.adults} min={1} onChange={(adults) => set({ adults })} />
        <Stepper label="Crianças" sub="Até 17 anos" icon="baby" slot={1} value={a.kids} onChange={(kids) => set({ kids })} />
        <Stepper label="Animais" icon="paw-print" slot={4} value={a.pets} onChange={(pets) => set({ pets })} />
      </Group>
      <Example label="Sua casa" text={n === 1 ? 'Um orçamento para **uma pessoa**. As decisões são só suas, e a reserva também.' : `Um orçamento para **${n} pessoas**${a.kids ? ', com escola, roupas e lanches na conta' : ''}. Vale montar este plano com quem divide a casa.`}>
        <Crowd items={people} />
      </Example>
    </>
  );
}

const HOMES: readonly ChoiceOption<NonNullable<PlanAnswers['home']>>[] = [
  { value: 'aluguel', label: 'Aluguel', sub: 'Pago todo mês', icon: 'key-round', slot: 0 }, { value: 'financiada', label: 'Financiada', sub: 'Ainda pago parcelas', icon: 'landmark', slot: 3 },
  { value: 'propria', label: 'Própria', sub: 'Já é minha', icon: 'house', slot: 4 }, { value: 'cedida', label: 'Com a família', sub: 'Ou casa cedida', icon: 'heart', slot: 1 },
];
function Housing({ a, set }: Props) {
  const { c } = useTheme();
  return (
    <>
      <Choices grid options={HOMES} value={a.home ? [a.home] : []} onPick={(home) => set({ home })} />
      <Example text="Em uma renda de **R$ 4.000**, ficar perto de **R$ 1.200** com moradia deixa espaço para o resto. É uma referência, não uma regra: depende da cidade.">
        <Meter total={100} parts={[{ label: 'Moradia', value: 30, color: c.accent, text: '30%' }]} />
      </Example>
    </>
  );
}

const MOVES: readonly ChoiceOption<PlanAnswers['moves'][number]>[] = [
  { value: 'carro', label: 'Carro', icon: 'car', slot: 2 }, { value: 'moto', label: 'Moto', icon: 'fuel', slot: 1 }, { value: 'publico', label: 'Ônibus ou metrô', icon: 'bus', slot: 4 },
  { value: 'app', label: 'App ou táxi', icon: 'smartphone', slot: 6 }, { value: 'bike', label: 'Bicicleta ou a pé', icon: 'bike', slot: 7 },
];
function Moves({ a, set }: Props) {
  const { cat } = useTheme();
  const { money } = useMoney();
  const car = [{ label: 'Combustível', v: 60_000 }, { label: 'Seguro', v: 22_000 }, { label: 'IPVA', v: 15_000 }, { label: 'Manutenção', v: 18_000 }];
  return (
    <>
      <Choices grid multi options={MOVES} value={a.moves} onPick={(m) => set({ moves: toggle(a.moves, m) })} />
      <Example text="Um carro que gasta **R$ 600** de combustível pode custar perto de **R$ 1.150** por mês quando entra o que não aparece na bomba.">
        <Meter parts={car.map((x, i) => ({ label: x.label, value: x.v, color: cat(i * 2), text: money(x.v).replace(',00', '') }))} />
      </Example>
    </>
  );
}

// ───────────── Sua renda ─────────────

const JOBS: readonly ChoiceOption<NonNullable<PlanAnswers['job']>>[] = [
  { value: 'clt', label: 'Carteira assinada', sub: 'Salário fixo, com 13º', icon: 'briefcase', slot: 0 }, { value: 'publico', label: 'Serviço público', sub: 'Renda estável', icon: 'landmark', slot: 2 },
  { value: 'autonomo', label: 'Por conta própria', sub: 'O valor muda todo mês', icon: 'wrench', slot: 1 }, { value: 'empresario', label: 'Meu negócio', sub: 'Pró-labore e lucro', icon: 'chart-line', slot: 6 },
  { value: 'aposentado', label: 'Aposentadoria ou pensão', icon: 'umbrella', slot: 4 }, { value: 'estudante', label: 'Bolsa ou ajuda da família', icon: 'graduation-cap', slot: 3 },
  { value: 'sem_renda', label: 'Sem renda agora', sub: 'O plano cuida do que você tem', icon: 'clock', slot: 7 },
];
function Job({ a, set }: Props) {
  const { c, cat } = useTheme();
  const loose = varies(a.job);
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun'];
  const wave = [62, 100, 48, 84, 40, 92];
  return (
    <>
      <Choices options={JOBS} value={a.job ? [a.job] : []} onPick={(job) => set({ job })} />
      <Example text={loose ? 'Quando a renda sobe e desce, o orçamento segue o **mês mais baixo**. Os meses altos enchem a reserva que segura os baixos.' : 'Com renda igual todo mês, o plano pode ser mais direto: o dinheiro já entra com **destino certo**.'}>
        <Bars items={months.map((label, i) => ({ label, value: loose ? wave[i] : 72, color: loose && wave[i] === 40 ? c.warning : cat(0) }))} height={54} />
      </Example>
    </>
  );
}

function Income({ a, set }: Props) {
  const { c } = useTheme();
  const { money } = useMoney();
  const loose = varies(a.job);
  return (
    <>
      <Card>
        <AmountInput label={loose ? 'Renda em um mês fraco' : 'Renda do mês'} value={a.income} onChange={(income) => set({ income })} />
        <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -8 }}>{loose ? 'por mês, no mês fraco' : 'por mês, já com os descontos'}</Txt>
      </Card>
      <Group>
        {loose ? <MoneyField first label="E em um mês bom?" value={a.incomeHigh} onChange={(incomeHigh) => set({ incomeHigh })} placeholder="Opcional" /> : null}
        <SelectField first={!loose} label={loose ? 'Costuma receber' : 'Dia do pagamento'} value={String(a.payDay)} onChange={(v) => set({ payDay: Number(v) })} options={DAYS} />
      </Group>
      {a.income > 0 ? (
        loose && a.incomeHigh > a.income ? (
          <Example label="No seu caso" text={`Em um mês bom sobram **${money(a.incomeHigh - a.income)}** além do plano. Três meses assim já são **${money((a.incomeHigh - a.income) * 3)}** de fôlego.`}>
            <Bars items={[{ label: 'Mês fraco', value: a.income, text: money(a.income, { compact: true }), color: c.warning }, { label: 'Mês bom', value: a.incomeHigh, text: money(a.incomeHigh, { compact: true }), color: c.positive }]} />
          </Example>
        ) : <Example label="No seu caso" text={`São **${money(Math.round(a.income / 30))}** por dia para viver, pagar e guardar. Todo gasto do mês cabe dentro desse número.`} />
      ) : <Example text="No holerite, procure **valor líquido** ou **líquido a receber**. Um salário de R$ 4.000 no contrato costuma cair menor na conta." />}
    </>
  );
}

const EXTRAS: readonly ChoiceOption<NonNullable<PlanAnswers['extraKind']>>[] = [
  { value: 'nao', label: 'Não, só a principal', icon: 'circle-check', slot: 7 }, { value: 'certa', label: 'Sim, todo mês', sub: 'Posso contar com ela', icon: 'repeat', slot: 4 },
  { value: 'incerta', label: 'De vez em quando', sub: 'Não sei quando nem quanto', icon: 'sparkles', slot: 5 },
];
function Extra({ a, set }: Props) {
  const { money } = useMoney();
  const some = a.extraKind === 'certa' || a.extraKind === 'incerta';
  return (
    <>
      <Choices options={EXTRAS} value={a.extraKind ? [a.extraKind] : []} onPick={(extraKind) => set({ extraKind, ...(extraKind === 'nao' ? { extra: 0 } : {}) })} />
      {some ? <Card><AmountInput label="Valor da renda extra" value={a.extra} onChange={(extra) => set({ extra })} /><Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -8 }}>{a.extraKind === 'certa' ? 'por mês' : 'quando entra, em média'}</Txt></Card> : null}
      <Example label={some && a.extra ? 'No seu caso' : 'Exemplo'} text={a.extraKind === 'certa' && a.extra
        ? `Seu orçamento passa a ser de **${money(planIncome(a))}** por mês.`
        : a.extraKind === 'incerta' ? `Dinheiro incerto fica **fora do orçamento**${a.extra ? `. Quando os ${money(a.extra)} vierem, eles aceleram seus planos em vez de pagar a conta de luz` : ' e vira acelerador dos seus planos'}.`
          : 'A Lia ganha R$ 3.000 e faz bolos nos fins de semana. As contas cabem no salário, e **os bolos pagaram a viagem**.'} />
    </>
  );
}

// ───────────── Seu dinheiro hoje ─────────────

function MainAccount({ a, set }: Props) {
  const { money } = useMoney();
  const cost = spentNow(a) || planIncome(a);
  return (
    <>
      <Group>
        <SelectField first label="Banco" value={a.bank} onChange={(bank) => set({ bank })} options={INSTITUTIONS.map((x) => ({ value: x.id, label: x.name }))} />
        <MoneyField label="Saldo de agora" value={a.balance} onChange={(balance) => set({ balance })} />
      </Group>
      <Example label={a.balance && cost ? 'No seu caso' : 'Exemplo'} text={a.balance && cost ? `**${money(a.balance)}** é ${a.balance >= cost ? 'mais do que' : `cerca de ${formatPct(a.balance / cost, 0)} de`} um mês da sua renda. Os cartões você inclui depois, em Cartões.` : 'Abra o app do banco, copie o saldo e pronto. Se preferir, **avance sem preencher** e cadastre depois.'} />
    </>
  );
}

const PLACES: readonly ChoiceOption<NonNullable<PlanAnswers['savedAt']>>[] = [
  { value: 'conta', label: 'Na própria conta', sub: 'Dentro do saldo que já informei', icon: 'wallet', slot: 2 }, { value: 'poupanca', label: 'Poupança', icon: 'piggy-bank', slot: 1 },
  { value: 'cdb', label: 'CDB ou caixinha', icon: 'layers', slot: 0 }, { value: 'tesouro', label: 'Tesouro Direto', icon: 'landmark', slot: 4 }, { value: 'especie', label: 'Em dinheiro', icon: 'banknote', slot: 7 },
];
function Saved({ a, set }: Props) {
  const { money } = useMoney();
  const cost = spentNow(a) || planIncome(a);
  return (
    <>
      <Card><AmountInput label="Total guardado" value={a.saved} onChange={(saved) => set({ saved })} /></Card>
      {a.saved > 0 ? <><Txt variant="headline">Onde ele está?</Txt><Choices grid options={PLACES} value={a.savedAt ? [a.savedAt] : []} onPick={(savedAt) => set({ savedAt })} /></> : null}
      <Example label={a.saved && cost ? 'No seu caso' : 'Exemplo'} text={a.saved && cost
        ? `Se a renda parasse hoje, esse valor cobriria perto de **${a.saved < cost ? `${Math.max(1, Math.round((a.saved / cost) * 30))} dias` : monthsText(Math.round(a.saved / cost))}** do que você ganha hoje.`
        : `Guardar **R$ 10 por dia** dá R$ 3.650 em um ano. É assim que quase toda reserva começa${cost ? `, inclusive para quem vive com ${money(cost)}` : ''}.`} />
    </>
  );
}

// ───────────── Seus gastos ─────────────

function Spending({ step, a, set }: Props & { step: PlanStep }) {
  const { c, cat } = useTheme();
  const { money } = useMoney();
  const list = spendCategories(step, a);
  const blank = list.some((x) => !a.spend[x]);
  const income = planIncome(a);
  const here = list.reduce((s, x) => s + (a.spend[x] ?? 0), 0);
  const before = spentNow(a) - here;
  const left = income - spentNow(a);
  return (
    <>
      <Card padded={false}>
        {list.map((id, i) => (
          <View key={id}>
            {i ? <Divider inset={68} /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg }}>
              <CategoryTile categoryId={id} size={36} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <MoneyField first label={categoryById(id).name} value={a.spend[id] ?? 0} onChange={(v) => set({ spend: { ...a.spend, [id]: v }, guessed: a.guessed.filter((x) => x !== id) })} />
                {a.guessed.includes(id) ? <Txt variant="caption" tone="accent" style={{ paddingLeft: space.lg, marginTop: -14, paddingBottom: 10 }}>Estimativa</Txt> : null}
              </View>
            </View>
          </View>
        ))}
      </Card>
      {blank ? <Button kind="secondary" icon="sparkles" label="Não sei: completar com estimativas" onPress={() => set(fillEstimates(step, a))} /> : null}
      <Example label="Seu mês até aqui" text={!income
        ? `Já são **${money(spentNow(a))}** por mês. Sem renda agora, este é o número que mais importa.`
        : left < 0 ? `Passou da renda em **${money(-left)}**. Tudo bem: melhor descobrir agora. O plano trabalha com isso.` : `De **${money(income)}**, ainda restam **${money(left)}** sem destino.`}>
        <Meter total={Math.max(income, 1)} parts={[
          { label: 'Já informado', value: before, color: cat(2), text: money(before, { compact: true }) }, { label: 'Nesta etapa', value: here, color: c.accent, text: money(here, { compact: true }) },
        ]} />
      </Example>
      {list.some((x) => a.guessed.includes(x)) ? <Txt variant="caption" tone="secondary">Estimativas são um ponto de partida calculado pela sua renda e pela sua casa, não o seu gasto real. Ajuste o que souber.</Txt> : null}
    </>
  );
}

function Yearly({ a, set }: Props) {
  const { cat } = useTheme();
  const { money } = useMoney();
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const total = a.yearly || 360_000;
  return (
    <>
      <Card><AmountInput label="Contas do ano" value={a.yearly} onChange={(yearly) => set({ yearly })} /><Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -8 }}>somando o ano inteiro</Txt></Card>
      <Example label={a.yearly ? 'No seu caso' : 'Exemplo'} text={`**${money(total)}** em janeiro assustam. Divididos em doze, viram **${money(a.yearly ? yearlyShare(a) : 30_000)}** por mês, e o boleto chega com o dinheiro já guardado.`}>
        <Bars items={months.map((label) => ({ label, value: 1, color: cat(5) }))} height={26} />
      </Example>
    </>
  );
}

// ───────────── Dívidas ─────────────

const DEBTS: readonly ChoiceOption<PlanDebtKind | 'nenhuma'>[] = [
  { value: 'nenhuma', label: 'Nenhuma', icon: 'circle-check', slot: 7 }, { value: 'cartao', label: 'Cartão em atraso', icon: 'credit-card', slot: 1 }, { value: 'parcelado', label: 'Fatura parcelada', icon: 'receipt-text', slot: 5 },
  { value: 'cheque', label: 'Cheque especial', icon: 'triangle-alert', slot: 3 }, { value: 'pessoal', label: 'Empréstimo', icon: 'hand-coins', slot: 6 }, { value: 'consignado', label: 'Consignado', icon: 'briefcase', slot: 0 },
  { value: 'veiculo', label: 'Carro ou moto', icon: 'car', slot: 2 }, { value: 'imovel', label: 'Casa ou terreno', icon: 'house', slot: 4 }, { value: 'outro', label: 'Outra', icon: 'ellipsis', slot: 7 },
];
function Debts({ a, set }: Props) {
  const kinds = new Set(a.debts.map((d) => d.kind));
  const add = (kind: PlanDebtKind) => set({ debts: [...a.debts, { id: uid(), kind, balance: 0, payment: 0 }].slice(0, 12) });
  const drop = async (gone: PlanDebt[]) => {
    if (gone.some((d) => d.balance > 0) && !(await confirm({ title: gone.length === 1 ? `Tirar ${DEBT_NAMES[gone[0].kind].toLowerCase()} do plano?` : 'Tirar essas dívidas do plano?', message: 'O que você digitou aqui será apagado.', confirmLabel: 'Tirar', destructive: true }))) return;
    set({ debts: a.debts.filter((d) => !gone.includes(d)) });
  };
  const pick = (k: PlanDebtKind | 'nenhuma') => {
    if (k === 'nenhuma') { if (a.debts.length) void drop(a.debts); } else if (kinds.has(k)) void drop(a.debts.filter((d) => d.kind === k));
    else add(k);
  };
  return (
    <>
      <Choices grid multi options={DEBTS} value={a.debts.length ? [...kinds] : ['nenhuma']} onPick={pick} />
      {a.debts.map((d) => <DebtCard key={d.id} d={d} onChange={(p) => set({ debts: a.debts.map((x) => (x.id === d.id ? { ...x, ...p } : x)) })} onAdd={() => add(d.kind)} onDrop={() => void drop([d])} />)}
      {a.debts.length ? null : <Example text="O Beto devia **R$ 2.000** no cartão a 15% ao mês. Pagando só R$ 300, nunca terminava: os juros sozinhos eram R$ 300. Com R$ 450, acabou em **oito meses**." />}
    </>
  );
}

const pctText = (v?: number) => (v === undefined ? '' : String(Number((v * 100).toFixed(2))).replace('.', ','));
function DebtCard({ d, onChange, onAdd, onDrop }: { d: PlanDebt; onChange: (p: Partial<PlanDebt>) => void; onAdd: () => void; onDrop: () => void }) {
  const { money } = useMoney();
  const rates = useFinance((s) => s.rates);
  const [rate, setRate] = useState(pctText(d.rate));
  const open = isOpenEnded(d.kind);
  const ready = d.balance > 0 && (open || (d.payment > 0 && !!d.left));
  const r = debtRate(d, rates);
  const months = open ? monthsToPay(d.balance, d.payment, r.rate) : d.left ?? null;
  const monthly = formatPct(r.rate, 1);
  const from = { informada: `Com **${monthly}** ao mês`, parcelas: `Pelas parcelas, os juros são de **${monthly}** ao mês`, media: `Pela média dos bancos, **${monthly}** ao mês` }[r.from];
  return (
    <View style={{ gap: space.md }}>
      <Group title={DEBT_NAMES[d.kind]}>
        <MoneyField first label="Quanto falta pagar" value={d.balance} onChange={(balance) => onChange({ balance })} />
        <MoneyField label={open ? 'Quanto paga por mês' : 'Valor da parcela'} value={d.payment} onChange={(payment) => onChange({ payment })} />
        {open ? null : <TextField label="Parcelas que faltam" value={d.left ? String(d.left) : ''} onChange={(t) => onChange({ left: Math.min(600, parseIntSafe(t.replace(/\D/g, '').slice(0, 3))) || undefined })} keyboardType="number-pad" placeholder="Ex.: 24" />}
        <NumberField label="Juros" suffix="% ao mês" value={rate} placeholder="Se souber" onChange={(t) => { setRate(t); onChange({ rate: t.trim() ? Math.min(1, parsePct(t)) : undefined }); }} />
        <SelectField label="Vence no" value={String(d.dueDay ?? 10)} onChange={(v) => onChange({ dueDay: Number(v) })} options={DAYS} />
      </Group>
      <Choices options={[{ value: 'atraso', label: 'Está atrasada', icon: 'circle-alert', slot: 3 }]} multi value={d.late ? ['atraso'] : []} onPick={() => onChange({ late: d.late ? undefined : true })} />
      {ready ? (
        <Example label="Essa dívida em números" text={`${from}, ela custa **${money(Math.round(d.balance * r.rate))}** de juros neste mês. ${months === null
          ? 'O que você paga **não cobre os juros**, então ela cresce mesmo assim. Vamos mudar isso.' : `No ritmo atual, termina em **${monthsText(months)}**.`}`} />
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.xl }}>
        <Press accessibilityLabel={`Adicionar outra: ${DEBT_NAMES[d.kind]}`} hitSlop={10} onPress={onAdd}><Txt variant="sub" tone="link">Adicionar outra igual</Txt></Press>
        <Press accessibilityLabel={`Tirar ${DEBT_NAMES[d.kind]}`} hitSlop={10} onPress={onDrop}><Txt variant="sub" tone="negative">Tirar</Txt></Press>
      </View>
    </View>
  );
}

// ───────────── Metas ─────────────

type Dream = 'viagem' | 'veiculo' | 'imovel' | 'festa' | 'estudos' | 'compra' | 'independencia';
const DREAMS: readonly (ChoiceOption<Dream> & { kind: PlanGoal['kind']; name: string; months: number; max: number })[] = [
  { value: 'viagem', label: 'Viajar', icon: 'plane', slot: 6, kind: 'viagem', name: 'Viagem', months: 12, max: 60 }, { value: 'veiculo', label: 'Carro ou moto', icon: 'car', slot: 5, kind: 'veiculo', name: 'Veículo', months: 36, max: 120 },
  { value: 'imovel', label: 'Casa própria', sub: 'Entrada ou total', icon: 'house', slot: 2, kind: 'imovel', name: 'Entrada da casa', months: 60, max: 240 }, { value: 'festa', label: 'Festa ou casamento', icon: 'party-popper', slot: 1, kind: 'outro', name: 'Festa', months: 18, max: 60 },
  { value: 'estudos', label: 'Estudar', icon: 'graduation-cap', slot: 3, kind: 'outro', name: 'Estudos', months: 18, max: 120 }, { value: 'compra', label: 'Uma compra grande', icon: 'shopping-bag', slot: 0, kind: 'outro', name: 'Compra', months: 8, max: 60 },
  { value: 'independencia', label: 'Aposentadoria', icon: 'sprout', slot: 7, kind: 'independencia', name: 'Aposentadoria', months: 240, max: 480 },
];
const dreamOf = (g: PlanGoal) => DREAMS.find((d) => d.kind === g.kind && (d.kind !== 'outro' || g.id.startsWith(`${d.value}-`))) ?? DREAMS[5];
function Goals({ a, set }: Props) {
  const drop = async (g: PlanGoal) => {
    if (g.target > 0 && !(await confirm({ title: `Tirar “${g.name}” do plano?`, message: 'O que você digitou aqui será apagado.', confirmLabel: 'Tirar', destructive: true }))) return;
    set({ goals: a.goals.filter((x) => x.id !== g.id) });
  };
  const pick = (v: Dream) => {
    const d = DREAMS.find((x) => x.value === v)!;
    const has = a.goals.filter((g) => dreamOf(g) === d);
    if (has.length) { void drop(has[has.length - 1]); return; }
    if (a.goals.length >= 3) return;
    set({ goals: [...a.goals, { id: `${v}-${uid()}`, kind: d.kind, name: d.name, target: 0, saved: 0, months: d.months }] });
  };
  return (
    <>
      <Choices grid multi options={DREAMS} value={a.goals.map((g) => dreamOf(g).value)} onPick={pick} />
      {a.goals.length >= 3 ? <Txt variant="caption" tone="secondary">Três objetivos por vez já é bastante. Quando um terminar, o próximo entra no lugar.</Txt> : null}
      {a.goals.map((g) => <GoalCard key={g.id} g={g} a={a} max={Math.max(dreamOf(g).max, g.months)} onChange={(p) => set({ goals: a.goals.map((x) => (x.id === g.id ? { ...x, ...p } : x)) })} />)}
      {a.goals.length ? null : <Example text="“Quero viajar” fica para depois. **“R$ 3.000 em um ano”** vira R$ 250 por mês, e isso cabe em uma conta. Se ainda não tiver um objetivo, avance: a reserva já é um ótimo começo." />}
    </>
  );
}
function GoalCard({ g, a, max, onChange }: { g: PlanGoal; a: PlanAnswers; max: number; onChange: (p: Partial<PlanGoal>) => void }) {
  const { c } = useTheme();
  const { money } = useMoney();
  const today = useToday();
  const investments = useFinance((s) => s.investments);
  const rates = useFinance((s) => s.rates);
  const need = goalNeed(g, today, { investments, rates });
  const income = planIncome(a);
  // Vinte e cinco anos de gastos: a referência mais usada para viver do que foi juntado.
  const enough = Math.round((spentNow(a) * 300) / 1_000_000) * 1_000_000;
  const long = max > 120;
  return (
    <Card style={{ gap: space.sm, paddingHorizontal: 0 }}>
      <View>
        <TextField first label="Objetivo" value={g.name} onChange={(name) => onChange({ name })} maxLength={40} returnKeyType="done" />
        <Divider />
        <MoneyField first label="Quanto custa hoje" value={g.target} onChange={(target) => onChange({ target })} />
        <Divider />
        <MoneyField first label="Já tenho para isso" value={g.saved} onChange={(saved) => onChange({ saved })} />
      </View>
      {g.kind === 'independencia' && enough > 0 && !g.target ? <View style={{ paddingHorizontal: space.lg }}><Button small kind="secondary" label={`Usar ${money(enough, { compact: true })}, 25 anos dos seus gastos`} onPress={() => onChange({ target: enough })} /></View> : null}
      <View style={{ paddingHorizontal: space.lg }}>
        <Slider label="Em quanto tempo" value={Math.min(max, g.months)} min={long ? 12 : 2} max={max} step={long ? 12 : 1} onChange={(months) => onChange({ months })} format={monthsText} />
      </View>
      {need > 0 ? (
        <View style={{ marginHorizontal: space.lg, padding: space.md, borderRadius: 14, backgroundColor: c.accentSoft }}>
          <Txt variant="sub">Pede perto de <Txt variant="sub" style={{ fontFamily: font.bold }}>{money(need)}</Txt> por mês{income ? `, ${formatPct(need / income, 0)} da sua renda` : ''}. {need > income * 0.3 && income ? 'Um prazo maior deixa mais leve.' : `São ${money(Math.ceil(need / 30))} por dia.`}</Txt>
        </View>
      ) : null}
    </Card>
  );
}

// ───────────── Seu jeito ─────────────

const ENDS: readonly ChoiceOption<NonNullable<PlanAnswers['monthEnd']>>[] = [
  { value: 'sobra', label: 'Sobra dinheiro', sub: 'E eu sei para onde ele vai', icon: 'trending-up', slot: 4 }, { value: 'zero', label: 'Fecha no zero', sub: 'Entra e sai na mesma medida', icon: 'minus', slot: 5 },
  { value: 'falta', label: 'Falta dinheiro', sub: 'Uso cartão ou limite para chegar lá', icon: 'triangle-alert', slot: 3 }, { value: 'nao_sei', label: 'Não sei dizer', sub: 'Nunca parei para olhar', icon: 'search', slot: 0 },
];
const MonthEnd = ({ a, set }: Props) => (
  <>
    <Choices options={ENDS} value={a.monthEnd ? [a.monthEnd] : []} onPick={(monthEnd) => set({ monthEnd })} />
    <Example text="A Carla jurava que sobrava. No papel sobravam R$ 500, na conta, nada. Eram **quatro entregas por semana** que ela nunca tinha somado." />
  </>
);

function Habits({ a, value, onPick, text }: { a: PlanAnswers; value: string[]; onPick: (c: string) => void; text: string }) {
  const { money } = useMoney();
  const options = HABITS.filter((c) => (a.spend[c] ?? 0) > 0).map((id): ChoiceOption<string> => { const x = categoryById(id); return { value: id, label: x.name, sub: money(a.spend[id], { compact: true }), icon: iconOr(x.icon), slot: x.colorSlot }; });
  return (
    <>
      <Choices grid multi options={options} value={value} onPick={onPick} />
      <Example text={text} />
    </>
  );
}

function Pace({ a, set }: Props) {
  const { cat } = useTheme();
  const { money } = useMoney();
  const today = useToday();
  const investments = useFinance((s) => s.investments);
  const rates = useFinance((s) => s.rates);
  const all = proposals(a, today, { investments, rates });
  const sub = { leve: 'Muda pouco a rotina e cria o hábito', equilibrado: 'Corta o que faz menos falta', firme: 'Aperta agora para chegar antes' };
  return (
    <>
      <Choices options={all.map((p, i) => ({ value: p.style, label: STYLE_NAMES[p.style], sub: sub[p.style], icon: (['coffee', 'activity', 'flame'] as const)[i], slot: [4, 0, 1][i] }))} value={a.pace ? [a.pace] : []} onPick={(pace) => set({ pace })} />
      {all.some((p) => toFuture(p) > 0) ? (
        <Example label="No seu caso" text="Quanto cada ritmo leva por mês para **dívidas, reserva e objetivos**.">
          <Bars items={all.map((p, i) => ({ label: STYLE_NAMES[p.style], value: toFuture(p), text: money(toFuture(p), { compact: true }), color: cat([4, 0, 1][i]) }))} />
        </Example>
      ) : <Example text="Quando o mês ainda não fecha, o ritmo muda menos. O primeiro passo é **parar de faltar**, e isso eu já deixo calculado." />}
    </>
  );
}
