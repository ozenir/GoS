import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

const MAX_BYTES = 20 * 1024 * 1024;

/** UTF-8 quando válido; senão Windows-1252, comum em OFX de bancos brasileiros. */
export function decodeText(bytes: Uint8Array): string {
  const utf8 = decodeUtf8(bytes);
  if (utf8 !== null) return utf8;
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

/** Decodificador próprio: o TextDecoder do Hermes não aceita `fatal`, necessário para detectar a codificação. */
function decodeUtf8(b: Uint8Array): string | null {
  const parts: string[] = [];
  let chunk: number[] = [];
  let i = b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0;
  while (i < b.length) {
    const c = b[i++];
    let need = 0;
    let code = c;
    if (c >= 0xf0 && c < 0xf5) { need = 3; code = c & 7; } else if (c >= 0xe0) { need = 2; code = c & 15; } else if (c >= 0xc2) { need = 1; code = c & 31; } else if (c >= 0x80) return null;
    if (c >= 0xf5) return null;
    for (; need > 0; need--) {
      const n = b[i++];
      if (n === undefined || (n & 0xc0) !== 0x80) return null;
      code = (code << 6) | (n & 63);
    }
    chunk.push(code);
    if (chunk.length >= 4096) { parts.push(String.fromCodePoint(...chunk)); chunk = []; }
  }
  parts.push(String.fromCodePoint(...chunk));
  return parts.join('');
}

/** Abre o seletor de arquivos; null se a pessoa cancelar. Serve para extratos e para backups. */
export async function pickStatement(): Promise<{ name: string; text: string } | null> {
  // Tipos MIME de OFX variam por aparelho e esconderiam arquivos válidos: a validação fica com o leitor.
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: true, base64: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if ((asset.size ?? 0) > MAX_BYTES) throw new Error('O arquivo é grande demais. O limite é 20 MB.');
  try {
    const bytes = Platform.OS === 'web' && asset.file
      ? new Uint8Array(await asset.file.arrayBuffer())
      : new Uint8Array(await new File(asset.uri).arrayBuffer());
    return { name: asset.name, text: decodeText(bytes) };
  } catch {
    throw new Error('Não foi possível abrir o arquivo.');
  }
}
