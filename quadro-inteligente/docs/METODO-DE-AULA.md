# Método de aula (aula particular, alunos com dificuldade de aprendizagem)

Este é o método adotado para **toda aula nova** do Quadro Inteligente. Ele foi testado na aula
**Pré-requisitos do pêndulo simples** (`server/src/samples/pendulum-prerequisites.ts`), que é a
referência: na dúvida, faça como ela.

O ponto de partida: quando o aluno "entende a aula, mas não consegue fazer sozinho", quase sempre
(1) falta um conhecimento anterior (um **tijolo**) ou (2) o "entendi" era só reconhecimento, não
capacidade de fazer. O método ataca as duas coisas, em passos pequenos, com muita prática guiada e
checagem constante.

## 1. Princípios

| Princípio | Na prática | Base |
|---|---|---|
| Partir do que o aluno já sabe | mapa de pré-requisitos + diagnóstico com uma pergunta por tijolo; só se revisa o que falhou | Ausubel |
| Passos pequenos, pouca coisa por tela | uma ideia por etapa; cada tijolo dividido em **entender** e **praticar**; nada de tela que role | Rosenshine; carga cognitiva (Sweller) |
| Concreto → desenho → fórmula | toda ideia nova começa com um objeto na mão (régua, barbante, estojo, pote, chaveiro) | sequência CRA (concreto–representação–abstrato) |
| Perguntar "por quê", não só "quanto dá" | cada tijolo abre com uma pergunta "Para pensar" | interrogação elaborativa |
| Derivar a regra, não entregá-la | a regra é deduzida no quadro, e a justificativa fica num rascunho | — |
| Checar o entendimento o tempo todo | uma **pergunta relâmpago** depois de cada ideia nova, com resposta esperada e o que fazer se errar | Rosenshine |
| Eu faço → fazemos juntos → você faz | exemplo resolvido pensando em voz alta; depois apoio que diminui: resolvido → juntos → com o cartão → **sem o cartão** | modelagem; exemplos resolvidos com apoio retirado (*fading*) |
| Tirar da memória o que não precisa estar lá | **cartão do procedimento**: os passos fixos, à vista durante a prática | carga cognitiva |
| Ajudar sem resolver por ele | **escada de dicas**: pergunta → apontar no desenho → pergunta mais dirigida → primeiro passo junto; só então a resposta, seguida de um item parecido | andaime (Wood, Bruner); zona de desenvolvimento proximal (Vygotsky) |
| Correção imediata e meta de acerto alta | corrigir linha por linha logo depois; 3 de 4 certas antes de seguir | feedback (Hattie); taxa de sucesso alta (Rosenshine) |
| Nomear o erro comum | nota **Cuidado** no quadro + alerta de erro frequente no painel | análise de erro |
| O aluno explica | fecho de cada tijolo: "explique com suas palavras", sem ajuda, com a resposta esperada para o professor | autoexplicação (Chi); técnica de Feynman |
| Tentar antes da teoria | desafio curto, sem nota, antes de qualquer fórmula | falha produtiva (Kapur) |
| Lembrar sem consulta, espaçado | aquecimento e **revisão relâmpago** no início de cada encontro, incluindo um tijolo antigo | prática de recuperação (Roediger e Karpicke); espaçamento |
| Misturar os tipos | exercícios misturados: primeiro escolher a ferramenta, depois resolver | intercalação (Rohrer) |
| Provar que sabe sozinho | ticket de saída sem consulta e problema irmão para outro dia | avaliação formativa |
| Clima seguro | "não sei" é resposta válida; elogiar a estratégia, não só o acerto; pausas; encontros de ~45 min | — |

## 2. Estrutura da aula

```
Encontro 1 · onde estamos        mapa → aquecimento → diagnóstico → gabarito com análise de erro → desafio
Encontro 2..n · os tijolos       revisão relâmpago → (tijolo k · entender → tijolo k · praticar) × poucos tijolos
Último encontro · juntar tudo    revisão relâmpago → mistura → explicar e conectar → ticket de saída
```

**Tijolo · entender** (`tN`), nesta ordem:

1. **Para pensar** — pergunta de por quê (nota no quadro).
2. **Experiência concreta** — objeto na mão; se der, uma tabela no quadro para o aluno preencher.
3. **Desenho** e **vocabulário** — o aluno aponta as partes no desenho; truques de memória quando houver.
4. **Regra derivada** no quadro (derivação com justificativa à margem) + **rascunho** com a demonstração.
5. **Pergunta relâmpago** — fala sem elemento no quadro; a orientação traz a resposta e o que fazer se errar.
6. **Exemplo resolvido, passo a passo** — o professor pensa em voz alta; os passos são os do cartão.

**Tijolo · praticar** (`tNp`), nesta ordem:

1. **Cartão do procedimento** (`tN-proc`) — 3 a 5 passos fixos, numerados.
2. **Apoio que diminui** (`tN-fade`) — tabela com as linhas *resolvido → juntos → com o cartão → sem o cartão*.
3. **Gabarito** (`tN-ans`) — correção imediata.
4. **Cuidado** (`tN-warn`) — o erro mais comum, dito para o aluno.
5. **Explique com suas palavras** — fala sem elemento no quadro; a orientação traz a resposta esperada.

## 3. Quadro × roteiro

- **No quadro, só o que se mostra ao aluno**: perguntas, desenhos, experiências, deduções, exemplos,
  cartões, exercícios e gabaritos. Nada de "regras da aula", plano de tempo, classificação de erros,
  rastreio ou instrução ao professor.
- **No roteiro, as falas e as orientações, em ordem cronológica.** Cada fala pode ter uma orientação
  (campo `cue` do segmento; terceiro item do `Say` em `kit.ts`), que aparece grifada em âmbar logo
  antes da fala — e também no PDF. `teacherNotes` fica vazio: tudo vira orientação no lugar certo.
- Falas curtas, frases simples, uma ideia por fala. Perguntas ao aluno são falas sem elemento no quadro.
- Uma etapa precisa caber numa tela (sem rolar). Se não couber, divida.

## 4. Como escrever no código

- Textos-padrão das orientações: `server/src/samples/metodo.ts` (`WHY`, `CRA`, `ME`, `CARD`, `FADE`,
  `CHECK`, `REVIEW`, `REVIEW_FIX`, `SESSION`, `hints(...)`, `explain(...)`; na aula de exercícios,
  também `RESOLVED`, `TWIN`, `CHALLENGE` e `solution(...)`). Complete cada um com o que é
  específico daquele tijolo (material, resposta esperada, dicas).
- Ids: `tN` / `tNp` para os tijolos, `eN` para a abertura de encontro; no quadro do `tNp`, `tN-proc`,
  `tN-fade` (última linha `"sem o cartão"`) e uma nota de tom `warning`. O erro frequente do tijolo
  (`commonMistakes`) aponta para o `tNp`.
- Notação: escolha as letras uma vez e mantenha em todas as etapas (ex.: arco `x`, raio `R`). Quando a
  aula seguinte usar outra letra, avise no roteiro e numa legenda do quadro.
- Verificação automática: registre a aula no teste com `assertMetodo(content, "nome")`
  (`server/test/metodo.ts`). Ele confere a estrutura acima, item a item.

## 5. Variante: aula de exercícios

Quando a aula é **focada em exercícios** (ex.: `server/src/samples/matematica-circulo.ts` — círculo,
arco e setor), a estrutura acima continua valendo, com três acréscimos:

- **O exemplo pensado em voz alta de cada ideia já é um exercício resolvido**, numerado no quadro
  ("Exercício resolvido 1 · …"). Entre as ideias entram etapas `xN`, uma por exercício resolvido
  avulso: enunciado + figura, resolução passo a passo (seguindo o cartão) e um **item gêmeo**
  ("Agora você: …") com gabarito. Orientações: `RESOLVED` (o aluno prevê o próximo passo do cartão
  antes de cada linha), `TWIN` (ele faz o gêmeo sozinho) e o que o exercício tem de novo.
- **Desafios** (`dN`) no último encontro: no quadro, **só o enunciado e a figura** — sem derivação,
  tabela, lista ou gabarito. A resolução completa fica **só no roteiro**, numa orientação feita com
  `solution(...)` ("Resolução (só no roteiro — não aparece no quadro): …"), depois de `CHALLENGE` e da
  escada de dicas (`hints(...)`). Inclua na resolução os erros esperados e caminhos alternativos.
- Uma **mistura** (`m1`) antes dos desafios, em que o aluno primeiro diz qual ferramenta e qual unidade
  o exercício pede, e só depois calcula.

Verificação: `assertExercicios(content, "nome", { resolved: 10, challenges: 5 })`
(`server/test/metodo.ts`), que inclui `assertMetodo` e confere a numeração dos exercícios resolvidos,
os itens gêmeos e que nenhum desafio mostra a resolução no quadro.

## 6. Checklist de revisão (antes de dar a aula por pronta)

- [ ] `npm test -w server` e `npm run typecheck` passam (inclui `assertMetodo`).
- [ ] Cada etapa cabe numa tela, sem rolar (conferir com capturas de tela).
- [ ] Nenhum texto cortado nem sobreposto: letras das fórmulas inteiras (o α do numerador, os
      índices), linhas da derivação sem encostar, rótulos dentro da figura e sem encavalar, rótulo de
      ângulo (α, 60°) dentro da abertura do ângulo. Confira com `node scripts/verificar-quadros.mjs <id>`
      (sistema rodando), que abre cada etapa em dois temas e aponta rolagem, corte e sobreposição.
- [ ] Nenhuma instrução ao professor no quadro; toda etapa tem orientação no roteiro.
- [ ] Cada tijolo tem: por quê, concreto, desenho, regra derivada com rascunho, pergunta relâmpago,
      exemplo pensado em voz alta, cartão, apoio que diminui até "sem o cartão", escada de dicas,
      correção imediata, cuidado e autoexplicação com resposta esperada.
- [ ] Os números dos exemplos e gabaritos conferem; as letras são as mesmas do começo ao fim.
- [ ] Cada encontro abre com revisão relâmpago sem consulta (com pelo menos um item antigo no último).
- [ ] Referências a "etapa N" nas orientações batem com a numeração atual.
- [ ] Termina com mistura, explicação do aluno, ticket de saída e problema irmão.
- [ ] Aula de exercícios: exercícios numerados sem buraco, item gêmeo em cada um e desafios com a
      resolução só no roteiro (`assertExercicios`).
