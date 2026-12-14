# Quadro Inteligente — instruções para o Claude

## Método de aula (obrigatório para toda aula nova)

Toda aula que criarmos ou reescrevermos segue **docs/METODO-DE-AULA.md** (aula particular, pensada
para alunos com dificuldade de aprendizagem). A aula de referência é
`server/src/samples/pendulum-prerequisites.ts`.

Resumo do que não pode faltar:

- No **quadro**, só o que se mostra ao aluno. Tudo o que é para o professor vai no **roteiro**, como
  orientação (`cue`) antes da fala a que se refere, em ordem cronológica; `teacherNotes` fica vazio.
- Cada ideia nova em duas etapas: **entender** (`tN`: por quê → concreto → desenho → regra derivada com
  rascunho → pergunta relâmpago → exemplo pensado em voz alta) e **praticar** (`tNp`: cartão do
  procedimento → resolvido / juntos / com o cartão / sem o cartão, com escada de dicas → correção
  imediata → cuidado → o aluno explica).
- Encontros curtos (~45 min), cada um aberto por revisão relâmpago sem consulta (`eN`); diagnóstico
  no começo; mistura, explicação e ticket de saída no fim.
- Use os textos-padrão de `server/src/samples/metodo.ts` e registre a aula no teste com
  `assertMetodo` (`server/test/metodo.ts`).
- Aula focada em exercícios: variante "aula de exercícios" do método (exercícios resolvidos numerados
  com item gêmeo, desafios com a resolução só no roteiro); verifique com `assertExercicios`. Referência:
  `server/src/samples/matematica-circulo.ts`.
- Revise com capturas de tela: nenhuma etapa pode precisar de rolagem, e nenhum texto pode ficar
  cortado ou sobreposto (fórmulas, rótulos de figura; rótulo de ângulo dentro da abertura). Rode
  `node scripts/verificar-quadros.mjs <id-da-aula>` com o sistema no ar: ele aponta rolagem, corte e
  sobreposição em todas as etapas. Corrija na regra geral (CSS/posicionamento), não só na aula.

## Comandos

- Testes: `npm test -w server` · Tipos: `npm run typecheck` · Build: `npm run build`
