# THE HIDDEN VARIABLE: GDD v1.0 (resumo de trabalho)

> Versão em Markdown do GDD original (PDF), para consulta rápida dentro do projeto.
> Em caso de divergência, o documento original prevalece. Decisões tomadas na implementação estão marcadas com **[impl]**.

## Controle

| Campo | Definição |
|---|---|
| Gênero | Puzzle estratégico de tabuleiro, lógica e aventura |
| Plataforma inicial | PC / Windows (desenvolvimento em macOS: suportado) |
| Motor | Unity 6.3 + C# + URP |
| Público | 6º ao 9º ano do Ensino Fundamental |
| Objetivo | Desenvolver raciocínio algébrico por manipulação espacial e resolução de puzzles |
| Escopo inicial | MVP: 1 mundo, 15 fases, mecânicas fundamentais |

**Princípio de design:** a matemática deve estar no sistema que governa o jogo, não na aparência de uma prova.

## 1. Visão

The Archive: câmaras e mecanismos abandonados. Cada sala é um tabuleiro com recursos limitados, obstáculos e dispositivos.

**Pilares:** aprendizagem invisível · manipulação física · descoberta · progressão inteligente · liberdade de solução.

Sensação desejada: "se eu juntar essas peças, libero espaço", "esses blocos representam a mesma coisa",
"se eu retirar daqui, preciso preservar a relação do outro lado", "agora entendi como essa máquina funciona".

## 2. Universo e identidade visual

Top-down ou isométrico; ambientes geométricos e legíveis. Peças com formas simples, silhuetas distintas e cores com símbolos.
Luz suave com brilho localizado em objetos ativos. Interface minimalista, sem aparência de aplicativo escolar.
Animações curtas e precisas. **Paleta:** azul (incógnitas), laranja (unidades), violeta (transformação), verde (validação).
Legibilidade: nunca depender só da cor. Ver `ArtDirection.md`.

## 3. Sistema central

Grade recomendada 7×7. Peças ocupam 1+ células; células bloqueadas e pontos de interação.
Regras: nada atravessa paredes; peças empurradas/arrastadas conforme o tipo; agrupadas ocupam várias células;
algumas exigem mecanismos; máquinas com sequência de ativação; desfazer e reiniciar.

## 4. Peças

Núcleo desconhecido (bloco azul com símbolo) · Unidade (cristal laranja, ±) · Agrupador (conector violeta) ·
Portal de transformação (anel verde) · Equilibrador (balança) · Multiplicador (engrenagem dourada).
Mesmo identificador de variável = mesma incógnita. Quantidade de peças ≠ valor de cada peça.

## 5. Operações

Adição/agrupamento (X + X = 2X) · Subtração (3X − X = 2X; polaridade oposta depois) ·
Multiplicação/distributiva (3(X + 2) = três grupos completos) · Divisão ((3X + 6) ÷ 3 = X + 2; se não divide, não ativa) ·
Equivalência (2X + 4 = 12 → retirar 4 dos dois lados → 2X = 8 → dividir por 2 → X = 4).

**Regra crítica:** toda transformação precisa preservar a equivalência.

## 6. Inventário

8 espaços. Categorias: núcleos, unidades, fragmentos, chaves, artefatos. Limite força planejamento;
reconhece combinações e mostra prévia, mas o jogador decide quando combinar.

## 7. Puzzles

Cada fase: objetivo, recursos, restrições, condição de conclusão.
Tipos: organização, distribuição, transformação, equilíbrio, descoberta.

## 8. Progressão

| Mundo | Nome | Habilidade |
|---|---|---|
| 01 | The Beginning | Reconhecimento (incógnitas, quantidades iguais, comparação, padrões) |
| 02 | The Assembly | Agrupamento (termos semelhantes, separação, negativos) |
| 03 | The Balance | Equivalência (operações nos dois lados, isolar incógnita) |
| 04 | The Machine | Transformações (distributiva, parênteses, simplificação, fatoração) |
| 05 | The Hidden Variable | Domínio (incógnitas nos dois lados, frações, equações combinadas) |

Etapas: descoberta → experimentação → autonomia → domínio. Dificuldade adaptativa por tentativas, erros e dicas
(não só tempo/movimentos).

## 9. Feedback

Mostrar consequência, não só certo/errado. Dicas graduais (observação, direcionamento, orientação, demonstração).
**Sistema Eureka:** após 3 erros consecutivos na mesma situação, intervenção contextual sem entregar a resposta.
Perfil de domínio por habilidade (dados internos; painel docente fora do MVP).

## 10. Economia

Até 3 fragmentos por fase: concluir, sem dicas, eficiência. Desbloqueiam aparências, temas, regiões e desafios.
Nenhum bônus resolve operações automaticamente.

## 11. Interface

A identificação · B tabuleiro · C inventário · D ações · E feedback.
Controles: WASD/setas, clique, arrastar, Espaço, Z, R, Esc. Teclado e mouse primeiro; toque depois.
**[impl]** H = dica, 1–8 = inventário, Shift + direção = virar.

## 12. Arquitetura técnica

URP · C# · câmera top-down 2D ou 2.5D (**[impl]** 2.5D inclinada, configurável em `GameConfig`) ·
ScriptableObjects + JSON (**[impl]** JSON é a fonte da verdade, SO embrulha) · save JSON local ·
**[impl]** UI Toolkit · Unity Audio. Módulos: Board, Piece, Algebra, Inventory, Puzzle, Progression, Feedback.
AlgebraSystem com AST e regras explícitas + testes automatizados.

## 13. Editor de fases

Grade, peças, mecanismos, objetivos, regras, validação, teste. **[impl]** *Tools ▸ The Hidden Variable ▸ Editor de Fases*.

## 14. MVP

1 mundo, 15 fases, 6 tipos de peças; agrupamento, retirada, divisão, equilíbrio, movimentação, inventário;
desfazer, reiniciar, validação, dicas, progressão, salvamento.
Fora: multiplayer, cinemáticas, personagens complexos, editor público, loja, mobile, painel docente.

## 15. Plano

1 Protótipo de movimentação → 2 Manipulação → 3 Motor algébrico → 4 Design de fases → 5 Arte e áudio → 6 Testes com estudantes.

## 16. Critérios de qualidade

Movimentação previsível · transformações inválidas nunca aceitas · soluções alternativas válidas reconhecidas ·
transferência de aprendizagem · dificuldade sem saltos · interface sem instruções longas ·
desfazer/reiniciar/salvar sem estados inconsistentes.

## Fase de referência 1.07: A Câmara dos Dois Núcleos

Porta exige 12 unidades. Recursos: 2 núcleos iguais, 4 unidades, 1 equilibrador. Sem destruir recursos.
2X + 4 = 12 → retirar 4 de cada lado → 2X = 8 → dividir ambos por 2 → X = 4 → inserir X = 4 no mecanismo final.
**[impl]** `Assets/Data/Levels/world01_level07.json`.
