/**
 * Catálogo da biblioteca: disciplinas e séries (etapas da educação básica).
 * As aulas salvas são organizadas em pastas Disciplina › Série.
 */

/** Disciplinas conhecidas, na ordem de exibição. */
export const SUBJECTS = ["Matemática", "Física", "Química", "Biologia", "Geografia", "História", "Língua Portuguesa", "Inglês"] as const;

/** Pasta das aulas cuja disciplina não foi identificada. */
export const OTHER_SUBJECT = "Outras disciplinas";

export const SUBJECT_COLOR: Record<string, string> = {
  "Matemática": "#2457C5",
  "Física": "#0E8A7A",
  "Química": "#C2582B",
  "Biologia": "#2E8B57",
  "Geografia": "#7B4FC9",
  "História": "#A86300",
  "Língua Portuguesa": "#BE3434",
  "Inglês": "#284A92",
};

/** Séries/etapas. "" = série não definida. */
export const GRADES = ["fund1", "fund2", "em1", "em2", "em3"] as const;
export type Grade = (typeof GRADES)[number] | "";

export const GRADE_LABELS: Record<Exclude<Grade, "">, { label: string; short: string; detail: string }> = {
  fund1: { label: "Ensino Fundamental I", short: "Fundamental I", detail: "1º ao 5º ano" },
  fund2: { label: "Ensino Fundamental II", short: "Fundamental II", detail: "6º ao 9º ano" },
  em1: { label: "Ensino Médio · 1º ano", short: "1º ano EM", detail: "1ª série do Ensino Médio" },
  em2: { label: "Ensino Médio · 2º ano", short: "2º ano EM", detail: "2ª série do Ensino Médio" },
  em3: { label: "Ensino Médio · 3º ano", short: "3º ano EM", detail: "3ª série do Ensino Médio" },
};

export const NO_GRADE_LABEL = "Série não definida";

export function gradeLabel(g: Grade): string {
  return g ? GRADE_LABELS[g].label : NO_GRADE_LABEL;
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

const SUBJECT_ALIASES: [RegExp, (typeof SUBJECTS)[number]][] = [
  [/^(matematica|mat\b|algebra|geometria|aritmetica|trigonometria|calculo|estatistica)/, "Matemática"],
  [/^(fisica|fis\b)/, "Física"],
  [/^(quimica|qui\b)/, "Química"],
  [/^(biologia|bio\b|ciencias biologicas)/, "Biologia"],
  [/^(geografia|geo\b)/, "Geografia"],
  [/^(historia|hist\b)/, "História"],
  [/^(lingua portuguesa|portugues|gramatica|literatura|redacao)/, "Língua Portuguesa"],
  [/^(ingles|lingua inglesa|english)/, "Inglês"],
];

/** Nome canônico da pasta da disciplina ("física" → "Física"; desconhecida → "Outras disciplinas"). */
export function subjectFolder(subject: string): string {
  const f = fold(subject);
  if (!f) return OTHER_SUBJECT;
  for (const [re, name] of SUBJECT_ALIASES) if (re.test(f)) return name;
  return OTHER_SUBJECT;
}

/** Identificador de URL de uma pasta de disciplina ("Língua Portuguesa" → "lingua-portuguesa"). */
export function subjectSlug(folder: string): string {
  return fold(folder).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * Deduz a série a partir de um texto livre de nível ("Ensino Médio — 1º ano",
 * "1ª série do EM", "8º ano", "Fundamental I"...). Retorna "" quando o texto
 * não permite decidir (ex.: "Ensino Médio", "Pré-vestibular").
 */
export function inferGrade(level: string): Grade {
  const f = fold(level);
  if (!f) return "";
  const medio = /(medio|\bem\b|\be\.m\.)/.test(f);
  const fundamental = /fundamental|\bef\b|anos (iniciais|finais)/.test(f);
  const year = f.match(/\b([1-9])\s*(?:º|o|ª|a)?\s*(?:ano|serie)\b/);
  if (medio && year) {
    const n = Number(year[1]);
    if (n >= 1 && n <= 3) return (`em${n}` as Grade);
  }
  if (medio && !fundamental) return "";
  if (/fundamental\s*(i{2}|2)\b|anos finais/.test(f)) return "fund2";
  if (/fundamental\s*(i|1)\b|anos iniciais/.test(f)) return "fund1";
  if (year) {
    const n = Number(year[1]);
    if (n <= 5) return "fund1";
    if (n <= 9) return "fund2";
  }
  return "";
}

export function isGrade(v: unknown): v is Grade {
  return v === "" || (typeof v === "string" && (GRADES as readonly string[]).includes(v));
}
