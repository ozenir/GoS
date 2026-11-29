/**
 * Física · Ensino Médio 1º ano — aulas prontas do sistema, na ordem do
 * currículo (conteúdos da BNCC, Ciências da Natureza e suas Tecnologias).
 * São gravadas na pasta Física › 1º ano EM da biblioteca. Logo depois de
 * cada aula vem a sua lista de questões resolvidas (pasta questoes/):
 * 1 aquecimento, 3 questões de ENEM e 2 de ITA, de provas aplicadas.
 */
import type { LessonContentInput, LessonIcon } from "@qi/shared";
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

const AULAS: { id: string; content: LessonContentInput }[] = [
  { id: "fisica-em1-01-grandezas-unidades", content: F1_GRANDEZAS },
  { id: "fisica-em1-01-grandezas-unidades-questoes", content: F1Q_GRANDEZAS },
  { id: "fisica-em1-02-movimento-uniforme", content: F1_MU },
  { id: "fisica-em1-02-movimento-uniforme-questoes", content: F1Q_MU },
  { id: "fisica-em1-03-muv", content: F1_MUV },
  { id: "fisica-em1-03-muv-questoes", content: F1Q_MUV },
  { id: "fisica-em1-04-queda-livre", content: F1_QUEDA },
  { id: "fisica-em1-04-queda-livre-questoes", content: F1Q_QUEDA },
  { id: "fisica-em1-vetores", content: F1_VETORES },
  { id: "fisica-em1-vetores-questoes", content: F1Q_VETORES },
  { id: "fisica-em1-05-lancamento-obliquo", content: F1_OBLIQUO },
  { id: "fisica-em1-05-lancamento-obliquo-questoes", content: F1Q_OBLIQUO },
  { id: "fisica-em1-06-movimento-circular", content: F1_MCU },
  { id: "fisica-em1-06-movimento-circular-questoes", content: F1Q_MCU },
  { id: "fisica-em1-07-leis-de-newton", content: F1_NEWTON },
  { id: "fisica-em1-07-leis-de-newton-questoes", content: F1Q_NEWTON },
  { id: "fisica-em1-08-atrito-plano-inclinado", content: F1_ATRITO },
  { id: "fisica-em1-08-atrito-plano-inclinado-questoes", content: F1Q_ATRITO },
  { id: "fisica-em1-polias", content: F1_POLIAS },
  { id: "fisica-em1-polias-questoes", content: F1Q_POLIAS },
  { id: "fisica-em1-forca-centripeta", content: F1_CENTRIPETA },
  { id: "fisica-em1-forca-centripeta-questoes", content: F1Q_CENTRIPETA },
  { id: "fisica-em1-09-trabalho-energia-potencia", content: F1_TRABALHO },
  { id: "fisica-em1-09-trabalho-energia-potencia-questoes", content: F1Q_TRABALHO },
  { id: "fisica-em1-10-conservacao-energia", content: F1_ENERGIA },
  { id: "fisica-em1-10-conservacao-energia-questoes", content: F1Q_ENERGIA },
  { id: "fisica-em1-forca-elastica", content: F1_ELASTICA },
  { id: "fisica-em1-forca-elastica-questoes", content: F1Q_ELASTICA },
  { id: "fisica-em1-11-quantidade-de-movimento", content: F1_MOMENTO },
  { id: "fisica-em1-11-quantidade-de-movimento-questoes", content: F1Q_MOMENTO },
  { id: "fisica-em1-12-gravitacao-kepler", content: F1_GRAVITACAO },
  { id: "fisica-em1-12-gravitacao-kepler-questoes", content: F1Q_GRAVITACAO },
  { id: "fisica-em1-equilibrio-ponto", content: F1_EQUILIBRIO_PONTO },
  { id: "fisica-em1-equilibrio-ponto-questoes", content: F1Q_EQUILIBRIO_PONTO },
  { id: "fisica-em1-momento-alavancas", content: F1_MOMENTO_ALAVANCAS },
  { id: "fisica-em1-momento-alavancas-questoes", content: F1Q_MOMENTO_ALAVANCAS },
  { id: "fisica-em1-hidrostatica", content: F1_HIDROSTATICA },
  { id: "fisica-em1-hidrostatica-questoes", content: F1Q_HIDROSTATICA },
  { id: "fisica-em1-empuxo", content: F1_EMPUXO },
  { id: "fisica-em1-empuxo-questoes", content: F1Q_EMPUXO },
];

/** Ícone da capa de cada aula na biblioteca; as listas de questões usam o caderno com lápis. */
const ICONES: Record<string, LessonIcon> = {
  "fisica-em1-01-grandezas-unidades": "grandezas",
  "fisica-em1-02-movimento-uniforme": "movimento-uniforme",
  "fisica-em1-03-muv": "muv",
  "fisica-em1-04-queda-livre": "queda-livre",
  "fisica-em1-vetores": "vetores",
  "fisica-em1-05-lancamento-obliquo": "lancamento",
  "fisica-em1-06-movimento-circular": "mcu",
  "fisica-em1-07-leis-de-newton": "newton",
  "fisica-em1-08-atrito-plano-inclinado": "plano-inclinado",
  "fisica-em1-polias": "polias",
  "fisica-em1-forca-centripeta": "centripeta",
  "fisica-em1-09-trabalho-energia-potencia": "trabalho",
  "fisica-em1-10-conservacao-energia": "energia",
  "fisica-em1-forca-elastica": "mola",
  "fisica-em1-11-quantidade-de-movimento": "colisao",
  "fisica-em1-12-gravitacao-kepler": "orbita",
  "fisica-em1-equilibrio-ponto": "equilibrio",
  "fisica-em1-momento-alavancas": "alavanca",
  "fisica-em1-hidrostatica": "pressao",
  "fisica-em1-empuxo": "empuxo",
};

export const FISICA_EM1: { id: string; icon: LessonIcon; content: LessonContentInput }[] = AULAS.map((a) => {
  const icon = a.id.endsWith("-questoes") ? "questoes" : ICONES[a.id];
  if (!icon) throw new Error(`Aula sem ícone: ${a.id}`);
  return { ...a, icon };
});
