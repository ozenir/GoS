/**
 * Atalhos das aulas de questões resolvidas (Física · 1º ano EM).
 * Cada questão vira duas etapas: o enunciado (com a leitura guiada) e a
 * resolução (com o gabarito e o macete). As questões são de provas reais;
 * a fonte fica no topo do quadro e nas notas do professor.
 */
import type { LeafEl, ScratchpadInput } from "@qi/shared";
import { LIST, NOTE, RES, step, T, TAB, type QA, type Say } from "../../kit.ts";

export type Nivel = "tranquila" | "enem" | "ita";
const NIVEL: Record<Nivel, string> = { tranquila: "Aquecimento", enem: "Nível ENEM", ita: "Nível ITA" };

export interface Questao {
  n: number;
  nivel: Nivel;
  /** Ex.: "ENEM 2026 · 2º dia · questão 113". */
  fonte: string;
  /** Título curto da etapa (sem LaTeX). */
  titulo: string;
  enunciado: string[];
  /** Alternativas na ordem A–E (sem a letra). Omitidas quando a questão foi adaptada para resposta aberta. */
  alternativas?: string[];
  figura?: LeafEl;
  /** Falas do enunciado: [leitura do texto, leitura da figura/alternativas e o que procurar]. */
  leitura: [string, string];
  /** Elementos da resolução, na ordem em que são escritos, com as falas. */
  resolucao: LeafEl[];
  fala: Say[];
  resposta: { latex: string; text: string };
  macete: [titulo: string, texto: string];
  /** Falas finais: [resposta, macete]. */
  fecho: [string, string];
  notas?: string;
  duvidas?: QA[];
  pads?: ScratchpadInput[];
}

export function questao(q: Questao) {
  const p = `q${q.n}`;
  const head = T(`${p}-t`, `Questão ${q.n} · ${NIVEL[q.nivel]} · ${q.fonte}`, "subtitle");
  const enun = q.enunciado.map((t, i) => T(`${p}-e${i}`, t, "body"));
  const fig = q.figura ? [q.figura] : [];
  const alts = q.alternativas ? [LIST(`${p}-alt`, q.alternativas.map((a, i) => `(${"ABCDE"[i]}) ${a}`), "bullet")] : [];
  const lida = [...fig, ...alts];
  const enunciado = step(`${p}a`, "interpretation", `Questão ${q.n}: ${q.titulo}`, `Ler e interpretar a questão ${q.n} (${NIVEL[q.nivel].toLowerCase()}).`, [head, ...enun, ...lida], [
    [q.leitura[0], [head.id, ...enun.map((e) => e.id)]],
    [q.leitura[1], lida.map((e) => e.id)],
  ], { newPage: true, notes: `Fonte: ${q.fonte}. ${q.notas ?? ""}`.trim() });
  const res = RES(`${p}-res`, `Questão ${q.n}`, q.resposta.latex, q.resposta.text);
  const mac = NOTE(`${p}-mac`, "tip", `Macete · ${q.macete[0]}`, q.macete[1]);
  const resolucao = step(`${p}b`, "solution", `Resolução da questão ${q.n}`, `Resolver a questão ${q.n} e fixar o macete.`, [...q.resolucao, res, mac], [
    ...q.fala,
    [q.fecho[0], [res.id]],
    [q.fecho[1], [mac.id]],
  ], { newPage: true, questions: q.duvidas, pads: q.pads });
  return [enunciado, resolucao];
}

/** Etapa de abertura: o mapa da lista. */
export function abertura(tema: string, linhas: [nivel: Nivel, prova: string, assunto: string][], fala: [string, string, string]) {
  return step("intro", "introduction", "Como vamos estudar esta lista", "Apresentar as questões, a ordem de dificuldade e o método.", [
    T("intro-t", `Questões resolvidas · ${tema}`, "title"),
    TAB("intro-tab", ["#", "Nível", "Prova", "Assunto"], linhas.map(([n, prova, assunto], i) => [`${i + 1}`, NIVEL[n], prova, assunto]), "1 aquecimento, 3 no nível do ENEM e 2 no nível do ITA"),
    LIST("intro-m", ["leia a pergunta antes do texto: ela diz o que procurar", "separe os dados e converta as unidades antes de calcular", "estime a resposta e confira a ordem de grandeza no fim"], "number", "variable"),
  ], [
    [fala[0], ["intro-t"]],
    [fala[1], ["intro-tab"]],
    [fala[2], ["intro-m"]],
  ]);
}

/** Etapa de fechamento: os macetes da lista. */
export function fechamento(macetes: string[], fala: [string, string]) {
  return step("fim", "conclusion", "Os macetes da lista", "Reunir as ideias que resolvem as questões.", [
    T("fim-t", "O que levar desta lista", "subtitle"),
    LIST("fim-l", macetes, "check", "variable"),
  ], [
    [fala[0], ["fim-t"]],
    [fala[1], ["fim-l"]],
  ], { newPage: true });
}
