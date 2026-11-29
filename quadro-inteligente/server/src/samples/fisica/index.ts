/**
 * Física — aulas prontas do sistema, organizadas por FUNDAMENTO (Mecânica ›
 * Gravitação, por exemplo), na ordem do currículo. Cada fundamento tem a sua
 * aula e a sua aula de exercícios (questões resolvidas: 1 aquecimento, 3 de
 * ENEM e 2 de ITA por bloco, de provas aplicadas). Quando mais de uma aula
 * pronta cobre o mesmo fundamento (ex.: Leis de Newton + Polias + Força
 * elástica), elas são juntadas numa só (ver merge.ts). Fundamentos sem aula
 * aparecem na biblioteca como "em preparação".
 */
import { areasOf, type LessonContentInput, type LessonIcon, type LessonRole } from "@qi/shared";
import { SAMPLE_SIMULATORS } from "../simulators.ts";
import { mergeLessons, mergeQuestionLists } from "./merge.ts";
import { F1_GRANDEZAS } from "./01-grandezas.ts";
import { F1_MU } from "./02-movimento-uniforme.ts";
import { F1_MUV } from "./03-muv.ts";
import { F1_QUEDA } from "./04-queda-livre.ts";
import { F1_OBLIQUO } from "./05-lancamento-obliquo.ts";
import { F1_MCU } from "./06-mcu.ts";
import { F1_NEWTON } from "./07-leis-de-newton.ts";
import { F1_ATRITO } from "./08-atrito-plano-inclinado.ts";
import { F1_TRABALHO } from "./09-trabalho-energia.ts";
import { F1_ENERGIA } from "./10-conservacao-energia.ts";
import { F1_MOMENTO } from "./11-quantidade-de-movimento.ts";
import { F1_GRAVITACAO } from "./12-gravitacao.ts";
import { F1_VETORES } from "./vetores.ts";
import { F1_POLIAS } from "./polias.ts";
import { F1_CENTRIPETA } from "./forca-centripeta.ts";
import { F1_ELASTICA } from "./forca-elastica.ts";
import { F1_EQUILIBRIO_PONTO } from "./equilibrio-ponto.ts";
import { F1_MOMENTO_ALAVANCAS } from "./momento-alavancas.ts";
import { F1_HIDROSTATICA } from "./hidrostatica.ts";
import { F1_EMPUXO } from "./empuxo.ts";
import { F1Q_GRANDEZAS } from "./questoes/01-grandezas.ts";
import { F1Q_MU } from "./questoes/02-movimento-uniforme.ts";
import { F1Q_MUV } from "./questoes/03-muv.ts";
import { F1Q_QUEDA } from "./questoes/04-queda-livre.ts";
import { F1Q_OBLIQUO } from "./questoes/05-lancamento-obliquo.ts";
import { F1Q_MCU } from "./questoes/06-mcu.ts";
import { F1Q_NEWTON } from "./questoes/07-leis-de-newton.ts";
import { F1Q_ATRITO } from "./questoes/08-atrito-plano-inclinado.ts";
import { F1Q_TRABALHO } from "./questoes/09-trabalho-energia.ts";
import { F1Q_ENERGIA } from "./questoes/10-conservacao-energia.ts";
import { F1Q_MOMENTO } from "./questoes/11-quantidade-de-movimento.ts";
import { F1Q_GRAVITACAO } from "./questoes/12-gravitacao.ts";
import { F1Q_VETORES } from "./questoes/vetores.ts";
import { F1Q_POLIAS } from "./questoes/polias.ts";
import { F1Q_CENTRIPETA } from "./questoes/forca-centripeta.ts";
import { F1Q_ELASTICA } from "./questoes/forca-elastica.ts";
import { F1Q_EQUILIBRIO_PONTO } from "./questoes/equilibrio-ponto.ts";
import { F1Q_MOMENTO_ALAVANCAS } from "./questoes/momento-alavancas.ts";
import { F1Q_HIDROSTATICA } from "./questoes/hidrostatica.ts";
import { F1Q_EMPUXO } from "./questoes/empuxo.ts";
import { F_KEPLER } from "./leis-de-kepler.ts";
import { FQ_KEPLER } from "./questoes/leis-de-kepler.ts";
import { F_INTRO_CINEMATICA } from "./introducao-cinematica.ts";
import { FQ_INTRO_CINEMATICA } from "./questoes/introducao-cinematica.ts";
import { F_ANALISE_GRAFICA } from "./analise-grafica.ts";
import { FQ_ANALISE_GRAFICA } from "./questoes/analise-grafica.ts";
import { F_COLISOES } from "./colisoes.ts";
import { FQ_COLISOES } from "./questoes/colisoes.ts";
import { F_HIDRODINAMICA } from "./hidrodinamica.ts";
import { FQ_HIDRODINAMICA } from "./questoes/hidrodinamica.ts";


type Fonte = { src: string; content: LessonContentInput; icon: LessonIcon };
/** Uma aula pronta e a sua lista de questões; `src` é o id antigo (chave do simulador e das anotações). */
const A = (src: string, content: LessonContentInput, questoes: LessonContentInput, icon: LessonIcon) => ({ aula: { src, content, icon } as Fonte, questoes: { src: `${src}-questoes`, content: questoes, icon } as Fonte });

const GRANDEZAS = A("fisica-em1-01-grandezas-unidades", F1_GRANDEZAS, F1Q_GRANDEZAS, "grandezas");
const MU = A("fisica-em1-02-movimento-uniforme", F1_MU, F1Q_MU, "movimento-uniforme");
const MUV = A("fisica-em1-03-muv", F1_MUV, F1Q_MUV, "muv");
const QUEDA = A("fisica-em1-04-queda-livre", F1_QUEDA, F1Q_QUEDA, "queda-livre");
const VETORES = A("fisica-em1-vetores", F1_VETORES, F1Q_VETORES, "vetores");
const OBLIQUO = A("fisica-em1-05-lancamento-obliquo", F1_OBLIQUO, F1Q_OBLIQUO, "lancamento");
const MCU = A("fisica-em1-06-movimento-circular", F1_MCU, F1Q_MCU, "mcu");
const NEWTON = A("fisica-em1-07-leis-de-newton", F1_NEWTON, F1Q_NEWTON, "newton");
const ATRITO = A("fisica-em1-08-atrito-plano-inclinado", F1_ATRITO, F1Q_ATRITO, "plano-inclinado");
const POLIAS = A("fisica-em1-polias", F1_POLIAS, F1Q_POLIAS, "polias");
const CENTRIPETA = A("fisica-em1-forca-centripeta", F1_CENTRIPETA, F1Q_CENTRIPETA, "centripeta");
const TRABALHO = A("fisica-em1-09-trabalho-energia-potencia", F1_TRABALHO, F1Q_TRABALHO, "trabalho");
const ENERGIA = A("fisica-em1-10-conservacao-energia", F1_ENERGIA, F1Q_ENERGIA, "energia");
const ELASTICA = A("fisica-em1-forca-elastica", F1_ELASTICA, F1Q_ELASTICA, "mola");
const MOMENTO = A("fisica-em1-11-quantidade-de-movimento", F1_MOMENTO, F1Q_MOMENTO, "colisao");
const GRAVITACAO = A("fisica-em1-12-gravitacao-kepler", F1_GRAVITACAO, F1Q_GRAVITACAO, "orbita");
const EQ_PONTO = A("fisica-em1-equilibrio-ponto", F1_EQUILIBRIO_PONTO, F1Q_EQUILIBRIO_PONTO, "equilibrio");
const ALAVANCAS = A("fisica-em1-momento-alavancas", F1_MOMENTO_ALAVANCAS, F1Q_MOMENTO_ALAVANCAS, "alavanca");
const HIDROSTATICA = A("fisica-em1-hidrostatica", F1_HIDROSTATICA, F1Q_HIDROSTATICA, "pressao");
const EMPUXO = A("fisica-em1-empuxo", F1_EMPUXO, F1Q_EMPUXO, "empuxo");
// aulas escritas já por fundamento (sem id antigo: `src` é o próprio id)
const KEPLER = A("fisica-leis-de-kepler", F_KEPLER, FQ_KEPLER, "kepler");
const GRAFICOS = A("fisica-analise-grafica", F_ANALISE_GRAFICA, FQ_ANALISE_GRAFICA, "graficos");
const COLISOES = A("fisica-colisoes", F_COLISOES, FQ_COLISOES, "choque");
const HIDRODINAMICA = A("fisica-hidrodinamica", F_HIDRODINAMICA, FQ_HIDRODINAMICA, "fluxo");
const INTRO = A("fisica-introducao-a-cinematica", F_INTRO_CINEMATICA, FQ_INTRO_CINEMATICA, "cinematica");

/**
 * Fundamento → aulas prontas que o cobrem (em ordem). Título e tema só são dados quando há
 * fusão; com uma aula só, valem os dela. Fundamentos ausentes ainda não têm aula.
 */
const FUNDAMENTOS: Record<string, { partes: ReturnType<typeof A>[]; titulo?: string; tema?: string }> = {
  "introducao-a-cinematica": { partes: [INTRO] },
  "movimento-retilineo-uniforme": { partes: [MU] },
  "movimento-retilineo-uniformemente-variado": { partes: [MUV] },
  "analise-grafica": { partes: [GRAFICOS] },
  "cinematica-vetorial": { partes: [VETORES] },
  lancamentos: { partes: [QUEDA, OBLIQUO], titulo: "Lançamentos: queda livre, lançamento vertical e oblíquo", tema: "Lançamentos — queda livre, lançamento vertical e lançamento oblíquo" },
  "movimento-circular": { partes: [MCU] },
  "leis-de-newton": { partes: [NEWTON, POLIAS, ELASTICA], titulo: "Leis de Newton: inércia, F = ma, ação e reação, polias e força elástica", tema: "Leis de Newton — as três leis, polias e blocos ligados, força elástica" },
  "atrito-e-resistencia-do-ar": { partes: [ATRITO] },
  "dinamica-do-movimento-circular": { partes: [CENTRIPETA] },
  "trabalho-e-energia": { partes: [TRABALHO, ENERGIA], titulo: "Trabalho e energia: trabalho, potência e conservação", tema: "Trabalho e energia — trabalho, potência, energia cinética e potencial, conservação" },
  "impulso-e-quantidade-de-movimento": { partes: [MOMENTO] },
  colisoes: { partes: [COLISOES] },
  "equilibrio-de-corpo-extenso": { partes: [EQ_PONTO, ALAVANCAS], titulo: "Equilíbrio: do ponto material ao corpo extenso", tema: "Equilíbrio — ponto material, momento de uma força e alavancas" },
  "leis-de-kepler": { partes: [KEPLER] },
  gravitacao: { partes: [GRAVITACAO] },
  hidrostatica: { partes: [HIDROSTATICA, EMPUXO], titulo: "Hidrostática: pressão, Stevin, Pascal e empuxo", tema: "Hidrostática — pressão, teorema de Stevin, princípio de Pascal e empuxo" },
  hidrodinamica: { partes: [HIDRODINAMICA] },
  "analise-dimensional": { partes: [GRANDEZAS] },
};

/** Sem série: o nível fica "Ensino Médio"; pré-requisitos sem o número antigo da aula ("Aula 8: leis de Newton" → "Leis de Newton"). */
function semSerie(c: LessonContentInput): LessonContentInput {
  const prereq = c.plan.prerequisites.map((p) => p.replace(/^Aulas? \d+(?:\s*e\s*\d+)?:\s*/, "")).map((p) => p.charAt(0).toUpperCase() + p.slice(1));
  return { ...c, plan: { ...c.plan, level: "Ensino Médio", prerequisites: [...new Set(prereq)] } };
}

/** O simulador da aula pronta (pela chave antiga) vai junto com ela para a fusão. */
const comSimulador = (f: Fonte): LessonContentInput => semSerie({ ...f.content, simulator: SAMPLE_SIMULATORS[f.src] ?? f.content.simulator ?? null });

/** `legacy`: ids antigos que viraram esta aula e como os ids das etapas mudaram (para levar as anotações do professor). */
export interface FisicaSample { id: string; icon: LessonIcon; unit: string; role: Exclude<LessonRole, "">; content: LessonContentInput; legacy: { id: string; step: (stepId: string) => string }[] }

/** Como os ids das etapas da parte i mudam na fusão (mesmas regras de merge.ts). */
const prefixo = (i: number) => (i === 0 ? "" : `${"abcdefgh"[i]}-`);
const etapaDaAula = (i: number) => (id: string) => prefixo(i) + id;
const etapaDaLista = (i: number, antes: number) => (id: string) => (/^q\d+/.test(id) ? id.replace(/^q(\d+)/, (_, n: string) => `q${Number(n) + antes}`) : prefixo(i) + id);
const questoesDe = (c: LessonContentInput) => c.steps.filter((st) => /^q\d+b$/.test(st.id)).length;

export const FISICA: FisicaSample[] = areasOf("Física").flatMap((area) =>
  area.units.flatMap((u): FisicaSample[] => {
    const f = FUNDAMENTOS[u.slug];
    if (!f) return [];
    const { partes } = f;
    const aulas = partes.map((p) => comSimulador(p.aula));
    const listas = partes.map((p) => comSimulador(p.questoes));
    // pré-requisitos que apontam para o próprio fundamento (uma das partes juntadas) saem; a lista pede a aula do fundamento
    const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const proprios = new Set([u.name, ...partes.flatMap((p) => [p.aula.content.plan.title, p.aula.content.plan.topic])].map(fold));
    const externo = (p: string) => !/^aula d[eo] /i.test(p) && !proprios.has(fold(p)) && !fold(u.name).startsWith(fold(p));
    const limpa = (c: LessonContentInput, extra: string[] = []): LessonContentInput => ({ ...c, plan: { ...c.plan, prerequisites: [...extra, ...c.plan.prerequisites.filter(externo)] } });
    const titulo = f.titulo ?? aulas[0].plan.title;
    const tema = f.tema ?? aulas[0].plan.topic;
    const id = `fisica-${u.slug}`;
    return [
      { id, icon: partes[0].aula.icon, unit: u.slug, role: "lesson", content: limpa(mergeLessons(titulo, tema, aulas)), legacy: partes.map((p, i) => ({ id: p.aula.src, step: etapaDaAula(i) })) },
      {
        id: `${id}-questoes`,
        icon: "questoes",
        unit: u.slug,
        role: "exercises",
        content: limpa(mergeQuestionLists(f.titulo ? `Questões resolvidas: ${u.name}` : listas[0].plan.title, f.tema ? `${f.tema} — questões de ENEM e ITA` : listas[0].plan.topic, listas), [`Aula de ${u.name}`]),
        legacy: partes.map((p, i) => ({ id: p.questoes.src, step: etapaDaLista(i, listas.slice(0, i).reduce((s, c) => s + questoesDe(c), 0)) })),
      },
    ];
  }),
);
