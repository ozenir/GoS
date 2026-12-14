/**
 * Textos-padrão das orientações pedagógicas (campo `cue` do roteiro) do
 * método de aula — docs/METODO-DE-AULA.md. Use-os em toda aula nova: o
 * verificador server/test/metodo.ts procura estas frases.
 */
export const WHY = "Pergunta de por quê: deixe o aluno tentar responder antes de seguir — não precisa acertar. Se ele já souber explicar, o tijolo está firme: acelere.";
export const CRA = "Concreto antes do abstrato: primeiro o objeto na mão, depois o desenho, só depois a fórmula.";
export const ME = "Eu faço (modelagem): resolva pensando em voz alta, inclusive as dúvidas (\"será que este lado encosta?\"). O aluno só observa; no fim, peça que ele diga com as palavras dele o que foi feito em cada linha.";
export const CARD = "Cartão do procedimento: tira da memória do aluno o que ele não precisa guardar de cabeça (menos carga cognitiva). Deixe-o à vista durante a prática e peça que ele leia cada passo em voz alta enquanto resolve. Ele pode copiar o cartão no caderno.";
export const FADE = "Apoio que diminui: eu faço → fazemos juntos → você faz com o cartão → você faz sem o cartão (cubra o cartão com uma folha). No modo Manual, pare depois desta fala e espere o aluno preencher as lacunas antes de revelar o gabarito.";
export const CHECK = "Corrija logo em seguida, linha por linha (feedback imediato), começando pelo que ele acertou. Meta: 3 de 4 linhas certas antes de seguir; se não, faça mais uma linha parecida, trocando os números.";
export const REVIEW = "Recuperação espaçada: abrir cada encontro puxando da memória o que foi visto antes fixa mais do que reler. Sem caderno e sem dicas; elogie o esforço de lembrar, não só o acerto.";
export const REVIEW_FIX = "Errou algum? Não reexplique tudo: refaça só aquele item junto com ele, em um minuto, e anote nas anotações privadas para perguntar de novo no próximo encontro.";
export const SESSION = "Faça só os tijolos que o diagnóstico apontou; pule os outros clicando no número da etapa na barra de progresso. Faça uma pausa curta (2–3 min) entre um tijolo e outro, e encerre o encontro antes de o aluno cansar — uns 45 minutos é um bom limite.";
export const hints = (a: string, b: string, c: string) =>
  `Escada de dicas, se ele travar (uma de cada vez, esperando uns 20 segundos entre elas): 1) ${a}; 2) ${b}; 3) ${c}; 4) faça o primeiro passo junto com ele. Só mostre a resposta depois disso — e, em seguida, dê um item parecido para ele fazer sozinho.`;
export const explain = (expected: string) => `Autoexplicação: não ajude e não complete a frase por ele. Resposta esperada: ${expected}`;

// --- Aula de exercícios (variante do método; docs/METODO-DE-AULA.md) ---
export const RESOLVED = "Exercício resolvido comentado: leia o enunciado junto com o aluno e peça que ele sublinhe os dados e diga com as palavras dele o que se pede. Antes de revelar cada linha da resolução, pergunte \"qual é o próximo passo do cartão?\" e espere a resposta (no modo Manual, pare depois desta fala). Ele copia a resolução no caderno.";
export const TWIN = "Item gêmeo: o mesmo raciocínio com outros números. Agora ele faz sozinho, com o cartão à vista, em uns 3 minutos — você só observa. Corrija na hora, começando pelo que ele acertou; se errar, refaça junto só o passo errado.";
export const CHALLENGE = "Desafio: sem o cartão e sem dicas no começo — dê uns 6 minutos para ele tentar no caderno. A resolução NÃO aparece no quadro: está só nas orientações desta etapa. Valorize a estratégia (desenhar, pintar a região, separar em peças) mais do que a conta.";
export const solution = (text: string) => `Resolução (só no roteiro — não aparece no quadro): ${text}`;
