import { useState } from 'react';
import { Platform, View } from 'react-native';

import { useFinance } from '@/core';

import { Group } from '../components/Card';
import { toast } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Row } from '../components/Rows';
import { afterSheet, Sheet } from '../components/Sheet';
import { Avatar } from '../components/Avatar';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { pickProfilePhoto } from '../profilePhoto';
import { useTheme } from '../theme';

/** Avatar grande que abre as opções de foto; `attempt` mostra o erro na própria tela. */
export function ProfilePhoto({ attempt }: { attempt: (f: () => Promise<unknown>) => void }) {
  const { c } = useTheme();
  const { name, photo } = useFinance((s) => s.profile);
  const setProfile = useFinance((s) => s.setProfile);
  const [open, setOpen] = useState(false);

  const pick = (from: 'camera' | 'galeria') => attempt(async () => {
    const picked = await pickProfilePhoto(from);
    if (!picked) return;
    setProfile({ photo: picked });
    haptic.success();
    toast('Foto atualizada');
  });
  const choose = (from: 'camera' | 'galeria') => {
    setOpen(false);
    afterSheet(() => pick(from));
  };
  const label = photo ? 'Editar foto' : 'Adicionar foto';
  // No navegador, sem foto a galeria é a única opção: abre direto.
  const start = () => (Platform.OS === 'web' && !photo ? pick('galeria') : setOpen(true));

  return (
    <>
      <Press accessibilityLabel={label} onPress={start} style={{ alignItems: 'center', gap: 6, paddingHorizontal: 12 }}>
        <View>
          <Avatar name={name} size={96} />
          <View style={{ position: 'absolute', right: -3, bottom: -3, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink, borderWidth: 3, borderColor: c.bg }}>
            <Icon name="camera" size={15} color={c.onInk} strokeWidth={2} />
          </View>
        </View>
        <View style={{ minHeight: 32, justifyContent: 'center' }}><Txt variant="callout" tone="link">{label}</Txt></View>
      </Press>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Foto do perfil">
        <Group footer="A foto fica nos seus dados: neste aparelho, no backup e, se você usar um, no seu servidor.">
          {Platform.OS === 'web' ? null : <Row first icon="camera" title="Tirar foto" onPress={() => choose('camera')} />}
          <Row first={Platform.OS === 'web'} icon="image" title="Escolher da galeria" onPress={() => choose('galeria')} />
          {photo ? <Row icon="trash-2" iconColor={c.negative} tone="negative" title="Remover foto" onPress={() => { setOpen(false); setProfile({ photo: undefined }); toast('Foto removida'); }} /> : null}
        </Group>
      </Sheet>
    </>
  );
}
