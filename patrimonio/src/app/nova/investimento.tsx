import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { ASSET_CLASS_LABELS, INSTITUTIONS, useFinance, useToday, type AssetClass, type Liquidity } from '@/core';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { DateField } from '@/ui/components/Dates';
import { AmountInput, MoneyField, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { LIQUIDITY, options } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';

const DATED: AssetClass[] = ['cdb', 'tesouro', 'lci_lca', 'fundos'];

export default function NovoInvestimento() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useToday();
  const existing = useFinance((s) => s.investments.find((a) => a.id === id));
  const add = useFinance((s) => s.addInvestment);
  const update = useFinance((s) => s.updateInvestment);
  const remove = useFinance((s) => s.removeInvestment);
  const [current, setCurrent] = useState(existing?.currentValue ?? 0);
  const [invested, setInvested] = useState(existing?.invested ?? 0);
  const [name, setName] = useState(existing?.name ?? '');
  const [cls, setCls] = useState<AssetClass>(existing?.assetClass ?? 'cdb');
  const [bank, setBank] = useState<string | undefined>(existing?.institutionId);
  const [start, setStart] = useState(existing?.startDate ?? today);
  const [rate, setRate] = useState(existing?.rateLabel ?? '');
  const [maturity, setMaturity] = useState<string | undefined>(existing?.maturity);
  const [liquidity, setLiquidity] = useState<Liquidity>(existing?.liquidity ?? 'diaria');
  const [taxes, setTaxes] = useState(existing?.taxes ?? 0);
  const dated = DATED.includes(cls);

  const save = () => {
    if (current <= 0 && !existing) throw new Error('Informe o valor atual.');
    if (!bank) throw new Error('Escolha a instituição.');
    const data = {
      name: name.trim() || ASSET_CLASS_LABELS[cls], assetClass: cls, institutionId: bank, invested: invested || current, startDate: start,
      rateLabel: rate.trim() || undefined, maturity: dated ? maturity : undefined, liquidity, taxes, currentValue: current,
    };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Investimento atualizado' : 'Investimento adicionado');
    goBack();
  };

  return (
    <ModalScreen
      title={existing ? 'Editar investimento' : 'Novo investimento'}
      onSave={save}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover investimento" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, message: 'O histórico deste ativo também é apagado.', confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Investimento removido'); goBack(); if (id) setTimeout(goBack, 0); }
        }} />
      ) : undefined}>
      <AmountInput label="Valor atual" value={current} onChange={setCurrent} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Valor atual</Txt>
      <Group>
        <SelectField first label="Tipo" value={cls} onChange={(v) => setCls(v as AssetClass)} options={options(ASSET_CLASS_LABELS)} />
        <SelectField label="Instituição" value={bank} onChange={setBank} options={INSTITUTIONS.map((x) => ({ value: x.id, label: x.name }))} />
        <TextField label="Nome" value={name} onChange={setName} placeholder={ASSET_CLASS_LABELS[cls]} maxLength={60} returnKeyType="done" />
        <MoneyField label="Total aplicado" value={invested} onChange={setInvested} />
      </Group>
      <Group>
        <DateField first label="Aplicado em" value={start} max={today} quick="passado" onChange={(d) => d && setStart(d)} />
        <TextField label="Taxa" value={rate} onChange={setRate} placeholder="Ex.: 110% do CDI" maxLength={40} returnKeyType="done" />
        {dated ? <DateField label="Vencimento" quick="prazo" optional value={maturity} min={start} onChange={setMaturity} /> : null}
        <SelectField label="Liquidez" value={liquidity} onChange={(v) => setLiquidity(v as Liquidity)} options={options(LIQUIDITY)} />
        <MoneyField label="Impostos e taxas" value={taxes} onChange={setTaxes} />
      </Group>
    </ModalScreen>
  );
}
