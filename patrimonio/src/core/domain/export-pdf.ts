import { strToU8, zlibSync } from 'fflate';
import type { Cell, CellType, Report, Table } from './export-tables';
import { DEMO_NOTE, display } from './export-tables';

/**
 * PDF escrito direto no aparelho, igual em iPhone, Android e navegador. Usa a Helvetica que todo leitor já tem,
 * então o arquivo sai pequeno e com texto que dá para buscar e copiar.
 */

// Larguras da Helvetica (normal e negrito) para os códigos 32 a 255 da WinAnsi, em milésimos do corpo.
const REGULAR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350, 556, 350, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500];
const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350, 556, 350, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556];

// Caracteres que a WinAnsi guarda entre 128 e 159, e os que ela não tem e têm um equivalente.
const EXTRA = new Map([...'€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'].map((ch, i) => [ch, String.fromCharCode(128 + i)] as const).filter(([ch]) => ch !== '\0'));
const SAME: Record<string, string> = { '→': '>', '←': '<', '−': '-', '\u2009': ' ', '\u202f': ' ', '\t': ' ', '\n': ' ' };

/** Uma letra por byte, na WinAnsi. Emoji some, letra de outro alfabeto vira "?". */
export function winAnsi(s: string): string {
  let out = '';
  for (const ch of s.normalize('NFC')) {
    const code = ch.codePointAt(0)!;
    if (SAME[ch]) out += SAME[ch];
    else if ((code >= 32 && code < 127) || (code >= 160 && code < 256)) out += ch;
    else if (EXTRA.has(ch)) out += EXTRA.get(ch);
    else {
      const base = ch.normalize('NFD')[0];
      if (base !== ch && base.charCodeAt(0) < 127) out += base;
      else if (/[\p{L}\p{N}]/u.test(ch)) out += '?';
    }
  }
  return out;
}

const widthOf = (s: string, size: number, bold = false): number => {
  const w = bold ? BOLD : REGULAR;
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += w[s.charCodeAt(i) - 32] ?? 0;
  return (sum * size) / 1000;
};

/** Quebra em linhas; palavra maior que a coluna é partida. */
function wrap(s: string, width: number, size: number, bold = false): string[] {
  const lines: string[] = [];
  let line = '';
  for (let word of s.split(' ')) {
    const joined = line ? `${line} ${word}` : word;
    if (widthOf(joined, size, bold) <= width) { line = joined; continue; }
    if (line) lines.push(line);
    while (widthOf(word, size, bold) > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && widthOf(word.slice(0, n), size, bold) > width) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    line = word;
  }
  return [...lines, line];
}

const INK = '.106 .122 .141';
const SOFT = '.357 .392 .439';
const RED = '.64 .153 .122';
const ACCENT = '.482 0 .784';
const LINE = '.86 .875 .895';
const MARGIN = 40;
const FOOT = 44;
const GAP = 12;
const SIZE = 8.5;
const LEAD = 11.5;
const PAD = 4.5;
const RIGHT = new Set<CellType>(['money', 'pct', 'int']);

/** Colunas de número ocupam o que precisam; as de texto dividem o resto conforme o conteúdo. */
function columnWidths(t: Table, total: number): number[] {
  const natural = t.columns.map((c, k) => {
    const label = Math.max(...winAnsi(c.label).split(' ').map((w) => widthOf(w, SIZE, true)));
    return Math.max(label, ...t.rows.map((r, i) => widthOf(winAnsi(display(r[k], c.type)), SIZE, t.total && i === t.rows.length - 1)));
  });
  const free = total - GAP * (t.columns.length - 1);
  const sum = natural.reduce((a, b) => a + b, 0);
  const isText = t.columns.map((c) => c.type === 'text');
  if (sum <= free) {
    // Sobra vai para as colunas, para a tabela ocupar a largura da página.
    return natural.map((w) => w + (free - sum) / natural.length);
  }
  const fixed = natural.reduce((a, w, k) => a + (isText[k] ? 0 : w), 0);
  let room = free - fixed;
  const out = natural.map((w, k) => (isText[k] ? 0 : w));
  // Textos curtos ficam inteiros; só os compridos encolhem.
  let open = natural.map((_, k) => k).filter((k) => isText[k]);
  while (open.length) {
    const share = room / open.length;
    const fits = open.filter((k) => natural[k] <= share);
    if (!fits.length) { for (const k of open) out[k] = Math.max(24, share); break; }
    for (const k of fits) { out[k] = natural[k]; room -= natural[k]; }
    open = open.filter((k) => !fits.includes(k));
  }
  return out;
}

export function toPdf(report: Report): Uint8Array {
  const wide = report.tables.some((t) => t.columns.length > 6);
  const [W, H] = wide ? [842, 595] : [595, 842];
  const inner = W - MARGIN * 2;
  const pages: string[][] = [];
  let y = 0;
  const n = (v: number) => String(Math.round(v * 100) / 100);
  const draw = (op: string) => { pages[pages.length - 1].push(op); };
  const escape = (s: string) => s.replace(/[\\()]/g, '\\$&');
  const put = (s: string, x: number, at: number, size = SIZE, color = INK, bold = false) => draw(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${n(x)} ${n(H - at)} Td (${escape(s)}) Tj ET`);
  const rule = (at: number, color = LINE, weight = 0.6) => draw(`${color} RG ${weight} w ${MARGIN} ${n(H - at)} m ${W - MARGIN} ${n(H - at)} l S`);
  const newPage = () => { pages.push([]); y = MARGIN; };
  const room = (h: number) => y + h <= H - FOOT;

  newPage();
  put(winAnsi('Patrimônio'), MARGIN, y + 8, 9, ACCENT, true);
  put(winAnsi(report.title), MARGIN, y + 34, 22, INK, true);
  put(winAnsi(`${report.owner ? `${report.owner} · ` : ''}${report.subtitle}`), MARGIN, y + 51, 10, SOFT);
  y += 62;
  if (report.demo) { put(winAnsi(DEMO_NOTE), MARGIN, y + 8, 9, '.54 .353 .071', true); y += 16; }
  rule(y, INK, 1.2);
  y += 26;

  for (const t of report.tables) {
    const widths = t.rows.length ? columnWidths(t, inner) : [];
    const cells = (values: string[], bold: boolean, color: (k: number) => string) => {
      const lines = values.map((v, k) => wrap(winAnsi(v), widths[k] + 0.01, SIZE, bold));
      const h = Math.max(...lines.map((l) => l.length)) * LEAD + PAD * 2;
      return { h, paint: () => {
        let x = MARGIN;
        lines.forEach((list, k) => {
          list.forEach((s, i) => put(s, RIGHT.has(t.columns[k].type) ? x + widths[k] - widthOf(s, SIZE, bold) : x, y + PAD + SIZE + i * LEAD - 0.5, SIZE, color(k), bold));
          x += widths[k] + GAP;
        });
        y += h;
      } };
    };
    const head = t.rows.length ? cells(t.columns.map((c) => c.label), true, () => SOFT) : null;
    // O título nunca fica sozinho no fim da página.
    if (!room(24 + (head?.h ?? 0) + 40)) newPage();
    put(winAnsi(t.title), MARGIN, y + 10, 13, INK, true);
    y += 20;
    if (!head) { put(winAnsi('Não há registros neste período.'), MARGIN, y + 10, 10, SOFT); y += 40; continue; }
    const top = () => { head.paint(); rule(y, SOFT, 0.8); };
    top();
    t.rows.forEach((r: Cell[], i) => {
      const total = !!t.total && i === t.rows.length - 1;
      const row = cells(r.map((v, k) => (total && v === null ? '' : display(v, t.columns[k].type))), total, (k) => (typeof r[k] === 'number' && (r[k] as number) < 0 ? RED : INK));
      if (!room(row.h)) { newPage(); top(); }
      if (total) rule(y, INK, 0.8);
      row.paint();
      if (!total) rule(y);
    });
    y += 28;
  }
  for (const note of report.notes) {
    const lines = wrap(winAnsi(note), inner, 9);
    if (!room(lines.length * 12)) newPage();
    lines.forEach((l) => { put(l, MARGIN, y + 9, 9, SOFT); y += 12; });
    y += 4;
  }
  const footer = winAnsi(`${report.title} · ${report.subtitle}`);
  pages.forEach((p, i) => {
    const label = winAnsi(`Página ${i + 1} de ${pages.length}`);
    const at = n(H - (H - 24));
    p.push(`BT /F1 8 Tf ${SOFT} rg ${MARGIN} ${at} Td (${escape(footer)}) Tj ET`, `BT /F1 8 Tf ${SOFT} rg ${n(W - MARGIN - widthOf(label, 8))} ${at} Td (${escape(label)}) Tj ET`);
  });

  // Objetos: 1 catálogo, 2 páginas, 3 e 4 fontes, 5 informações, depois um par (página, conteúdo) por folha.
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const write = (b: Uint8Array | string) => { const u = typeof b === 'string' ? strToU8(b, true) : b; parts.push(u); size += u.length; };
  const object = (id: number, body: string, stream?: Uint8Array) => {
    offsets[id] = size;
    write(`${id} 0 obj\n${body}\n`);
    if (stream) { write('stream\n'); write(stream); write('\nendstream\n'); }
    write('endobj\n');
  };
  write('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`);
  object(3, font('Helvetica'));
  object(4, font('Helvetica-Bold'));
  object(5, `<< /Title (${escape(footer)}) /Creator (${winAnsi('Patrimônio')}) >>`);
  pages.forEach((p, i) => {
    const content = zlibSync(strToU8(p.join('\n'), true));
    object(6 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`);
    object(7 + i * 2, `<< /Length ${content.length} /Filter /FlateDecode >>`, content);
  });
  const xref = size;
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
