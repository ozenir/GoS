import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { Period } from '../types';
import { serializeBackup } from '../domain/backup';
import { buildReport, type ReportFormat, reportFileName, type ReportKind, toCsv, toHtml, toXlsx } from '../domain/export-tables';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';

const TYPES = {
  pdf: { mime: 'application/pdf', uti: 'com.adobe.pdf' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', uti: 'org.openxmlformats.spreadsheetml.sheet' },
  csv: { mime: 'text/csv', uti: 'public.comma-separated-values-text' },
  json: { mime: 'application/json', uti: 'public.json' },
} as const;

async function downloadOnWeb(name: string, content: string | Uint8Array, mime: string): Promise<void> {
  // No celular, a folha de compartilhar salva em Arquivos; instalado na Tela de Início, o download abriria sem volta.
  const file = new globalThis.File([content as BlobPart], name, { type: mime });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(new Blob([content as BlobPart], { type: `${mime}${typeof content === 'string' ? ';charset=utf-8' : ''}` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Na web, expo-print imprime a própria página; um iframe imprime só o relatório. */
function printOnWeb(html: string): Promise<void> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    frame.onload = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 60_000);
      resolve();
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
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

async function deliver(name: string, content: string | Uint8Array, type: 'xlsx' | 'csv' | 'json'): Promise<void> {
  if (Platform.OS === 'web') return downloadOnWeb(name, content, TYPES[type].mime);
  const file = exportFile(name);
  file.create({ overwrite: true });
  await file.write(content);
  await share(file, type);
}

/** Gera o relatório e abre a folha de compartilhamento (na web, baixa o arquivo ou abre a impressão). */
export async function exportReport(kind: ReportKind, format: ReportFormat, period: Period): Promise<void> {
  const report = buildReport(kind, useFinance.getState(), period, systemToday());
  const name = reportFileName(kind, format, period);
  if (format === 'csv') return deliver(name, toCsv(report), 'csv');
  if (format === 'xlsx') return deliver(name, toXlsx(report), 'xlsx');
  const html = toHtml(report);
  if (Platform.OS === 'web') return printOnWeb(html);
  // A4 em pontos.
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  const target = exportFile(name);
  const source = new File(uri);
  await source.copy(target);
  source.delete();
  return share(target, 'pdf');
}

/** Cópia completa dos dados em JSON, sem criptografia: a pessoa escolhe onde guardar. */
export async function exportBackup(): Promise<void> {
  await deliver(`patrimonio-backup-${systemToday()}.json`, serializeBackup(useFinance.getState(), new Date().toISOString()), 'json');
}
