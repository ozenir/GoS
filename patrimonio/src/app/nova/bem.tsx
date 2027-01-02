import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useFinance, type AssetKind } from '@/core';
import { Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { AmountInput, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { ASSET_KIND } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';

export default function NovoBem() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useFinance((s) => s.assets.find((a) => a.id === id));
  const add = useFinance((s) => s.addAsset);
  const update = useFinance((s) => s.updateAsset);
  const remove = useFinance((s) => s.removeAsset);
  const [value, setValue] = useState(existing?.value ?? 0);
  const [kind, setKind] = useState<AssetKind>(existing?.kind ?? 'imovel');
  const [name, setName] = useState(existing?.name ?? '');
  const save = () => {
    const data = { name: name.trim() || ASSET_KIND[kind].label, kind, value };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Bem atualizado' : 'Bem adicionado');
    goBack();
  };
  return (
    <ModalScreen
      title={existing ? 'Editar bem' : 'Novo bem'}
      onSave={save}
      canSave={value > 0}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover bem" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Bem removido'); goBack(); }
        }} />
      ) : undefined}>
      <AmountInput label="Valor de mercado" value={value} onChange={setValue} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Quanto vale hoje</Txt>
      <Segmented label="Tipo" value={kind} onChange={setKind} options={(Object.keys(ASSET_KIND) as AssetKind[]).map((k) => ({ value: k, label: k === 'outro' ? 'Outro' : ASSET_KIND[k].label }))} />
      <Group footer="Para o carro, a tabela Fipe é uma boa referência.">
        <TextField first label="Nome" value={name} onChange={setName} placeholder={ASSET_KIND[kind].label} maxLength={60} returnKeyType="done" />
      </Group>
    </ModalScreen>
  );
}
