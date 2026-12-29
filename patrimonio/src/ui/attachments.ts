import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { useFinance, type Transaction } from '@/core';

/** Na web não há onde guardar o arquivo com segurança. */
export const RECEIPTS_AVAILABLE = Platform.OS !== 'web';

const OWN = /^comprovante-[\w-]+\.jpg$/;

/** Guarda-se só o nome: no iOS, o caminho da pasta do app muda a cada atualização. */
export const receiptUri = (stored: string): string => (OWN.test(stored) && RECEIPTS_AVAILABLE ? new File(Paths.document, stored).uri : stored);

/** A foto não é sincronizada: em outro aparelho fica só a indicação de que ela existe. */
export function receiptHere(stored: string): boolean {
  if (!OWN.test(stored)) return true;
  try { return RECEIPTS_AVAILABLE && new File(Paths.document, stored).exists; } catch { return false; }
}

/** Escolhe um comprovante e guarda uma cópia do app: o arquivo do seletor é temporário. */
export async function pickReceipt(from: 'camera' | 'galeria'): Promise<string | null> {
  if (from === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Permita o acesso à câmera nos ajustes do aparelho.');
  }
  const run = from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await run({ mediaTypes: ['images'], quality: 0.6 });
  const uri = result.canceled ? null : result.assets[0]?.uri;
  if (!uri) return null;
  const name = `comprovante-${randomUUID()}.jpg`;
  await new File(uri).copy(new File(Paths.document, name));
  return name;
}

const receipts = (list: readonly Transaction[]) => new Set(list.flatMap((t) => (t.attachmentUri && OWN.test(t.attachmentUri) ? [t.attachmentUri] : [])));

/**
 * Apaga do aparelho todo comprovante que deixou de ser usado: exclusão, troca, restauração
 * de backup ou "apagar tudo". Um único lugar, para nenhum caminho deixar documento para trás.
 */
export function watchReceipts(): () => void {
  if (!RECEIPTS_AVAILABLE) return () => {};
  return useFinance.subscribe((now, before) => {
    if (now.transactions === before.transactions && now.shelf === before.shelf) return;
    // Os espaços guardados também contam: trocar de espaço não pode apagar os comprovantes do outro.
    const all = (s: typeof now) => [...s.transactions, ...s.shelf.flatMap((x) => x.data.transactions)];
    const kept = receipts(all(now));
    for (const name of receipts(all(before))) {
      if (kept.has(name)) continue;
      try {
        const file = new File(Paths.document, name);
        if (file.exists) file.delete();
      } catch {
        // Arquivo já removido pelo sistema.
      }
    }
  });
}
