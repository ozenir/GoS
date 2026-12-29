import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Period } from '../types';
import { serializeBackup } from '../domain/backup';
import { toPdf } from '../domain/export-pdf';
import { buildReport, type ReportFormat, reportFileName, type ReportKind, toCsv, toXlsx } from '../domain/export-tables';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';

const TYPES = {
  pdf: { mime: 'application/pdf', uti: 'com.adobe.pdf' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', uti: 'org.openxmlformats.spreadsheetml.sheet' },
  csv: { mime: 'text/csv', uti: 'public.comma-separated-values-text' },
  json: { mime: 'application/json', uti: 'public.json' },
} as const;

/** O que aconteceu com o arquivo, para a tela contar à pessoa. */
export interface Exported { name: string; bytes: number; how: 'compartilhado' | 'baixado' | 'cancelado'; canShare: boolean }

let last: { file: globalThis.File; url: string } | null = null;

// No iPhone, a folha de compartilhar é o caminho que salva em Arquivos: com o app na Tela de Início, o download pode não aparecer.
const isAppleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Entrega de novo o último arquivo, por outro caminho. Precisa sair direto do toque, senão o navegador recusa. */
export async function deliverAgain(how: 'compartilhar' | 'baixar'): Promise<Exported> {
  if (!last) throw new Error('O arquivo não está mais disponível. Exporte de novo.');
  const { file, url } = last;
  const canShare = !!navigator.canShare?.({ files: [file] });
  const done = (result: Exported['how']): Exported => ({ name: file.name, bytes: file.size, how: result, canShare });
  if (how === 'compartilhar' && canShare) {
    try {
      await navigator.share({ files: [file] });
      return done('compartilhado');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return done('cancelado');
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return done('baixado');
}

function deliverOnWeb(name: string, content: string | Uint8Array, mime: string): Promise<Exported> {
  // O endereço vale até a próxima exportação: o navegador pode pedir permissão antes de baixar.
  if (last) URL.revokeObjectURL(last.url);
  const file = new globalThis.File([content as BlobPart], name, { type: mime });
  last = { file, url: URL.createObjectURL(file) };
  return deliverAgain(isAppleTouch() ? 'compartilhar' : 'baixar');
}

/** Apaga relatórios e backups deixados no cache. */
export function clearExports(): void {
  if (Platform.OS === 'web') return;
  const dir = new Directory(Paths.cache, 'exportacoes');
  if (dir.exists) dir.delete();
}

/** Pasta própria no cache, esvaziada a cada exportação: dados financeiros não ficam acumulados no aparelho. */
function exportFile(name: string): File {
  const dir = new Directory(Paths.cache, 'exportacoes');
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true, idempotent: true });
  return new File(dir, name);
}

async function share(file: File, type: keyof typeof TYPES): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('O compartilhamento não está disponível neste aparelho.');
  await Sharing.shareAsync(file.uri, { mimeType: TYPES[type].mime, UTI: TYPES[type].uti, dialogTitle: 'Exportar arquivo' });
}

async function deliver(name: string, content: string | Uint8Array, type: keyof typeof TYPES): Promise<Exported> {
  if (Platform.OS === 'web') return deliverOnWeb(name, content, TYPES[type].mime);
  const file = exportFile(name);
  file.create({ overwrite: true });
  await file.write(content);
  await share(file, type);
  return { name, bytes: file.size ?? 0, how: 'compartilhado', canShare: true };
}

/** Gera o relatório no aparelho e abre a folha de compartilhar ou baixa o arquivo. */
export async function exportReport(kind: ReportKind, format: ReportFormat, period: Period): Promise<Exported> {
  const report = buildReport(kind, useFinance.getState(), period, systemToday());
  return deliver(reportFileName(kind, format, period), { pdf: toPdf, xlsx: toXlsx, csv: toCsv }[format](report), format);
}

/** Cópia completa dos dados em JSON, sem criptografia: a pessoa escolhe onde guardar. */
export async function exportBackup(): Promise<Exported> {
  return deliver(`patrimonio-backup-${systemToday()}.json`, serializeBackup(useFinance.getState(), new Date().toISOString()), 'json');
}

export const deliverJson = (name: string, data: unknown): Promise<Exported> => deliver(`${name}-${systemToday()}.json`, JSON.stringify(data, null, 1), 'json');
