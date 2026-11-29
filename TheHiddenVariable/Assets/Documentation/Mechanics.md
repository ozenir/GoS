# Mecânicas: regras e implementação

Mapa entre o GDD (seções 3 a 10) e o código. Cada regra abaixo tem teste em `Assets/Tests/EditMode`.

## Tabuleiro e movimento (GDD 3)

- Grade configurável por fase (recomendado 7×7 de área útil). `TerrainType`: piso, parede, vazio.
- Jogador anda com WASD; se o movimento é bloqueado, ele **vira** (sem contar movimento). Shift + direção só vira.
- Empurrar: peça empurrável à frente se move uma célula se o destino estiver livre. `rules.chainPush` permite empurrar fileiras.
- Estruturas multi-célula só se movem se **todas** as células de destino estiverem livres.
- Peças **presas** (balança selada) não se movem; tentar movê-las é uma operação rejeitada.
- Desfazer (Z) e reiniciar (R) usam snapshots; reiniciar também pode ser desfeito.

## Peças (GDD 4)

| Peça | Classe/estado | Valor (`Entity.Value`) |
|---|---|---|
| Núcleo desconhecido | `EntityKind.UnknownCore` | `x` (variável; o número fica em `WorldState.HiddenValues`) |
| Unidade | `EntityKind.Unit` | constante ±n |
| Estrutura agrupada | `EntityKind.Group` + `Segments` | soma dos segmentos (`3x`, `x + 2`…) |
| Agrupador | `GrouperRule` / `GrouperState` | — |
| Portal | `PortalRule` / `PortalState` | — |
| Equilibrador | `BalanceRule` / `BalanceState` | — |
| Multiplicador | `MultiplierRule` / `MultiplierState` | — |
| Divisor | `DividerRule` / `DividerState` | — |

Separação exigida pelo GDD 12.4: **visual** (`Kind`, `Segments` → `EntityView`), **expressão** (`Value`),
**valor oculto** (`HiddenValues`), **operação** (comandos/regras) e **validade** (`EquivalenceValidator`).

## Operações (GDD 5)

| GDD | Implementação |
|---|---|
| 5.1 Adição/agrupamento | `TermRules.CanGroup` (só termos semelhantes: 3X + 2X sim, 3X + 2Y não) → `GrouperRule`, `CombineInventoryCommand` |
| 5.2 Subtração | `RemoveFromBothSides`; negativos via unidades de valor −1 e `portal` `negate` |
| 5.3 Multiplicação/distributiva | `StructuralOps.Replicate` / `Distribute` → `MultiplierRule` (copia o conjunto completo) |
| 5.4 Divisão | `Polynomial.TryDivideIntoWholeParts` → `DividerRule` (não ativa se não divide igualmente) |
| 5.5 Equivalência | `EquationOperation.Apply` + `EquivalenceValidator`: (L−R) depois = k·(L−R) antes, k ≠ 0 |

**Regra crítica:** o jogo nunca aceita uma sequência inválida só porque chega ao número certo.
`ValueLockRule` exige valor correto **e** incógnita revelada por operações válidas.

**Liberdade de solução:** qualquer caminho que preserve a equivalência é aceito
(ex.: dividir 2x + 4 = 12 por 2 antes de retirar as unidades), pois a validação é genérica, não um roteiro.

## Inventário (GDD 6)

8 espaços (configurável). Uma estrutura agrupada ocupa 1 espaço (incentivo a planejar).
O inventário **mostra** combinações possíveis (borda violeta), mas só une quando o jogador escolhe (selecionar 1 e depois o outro).

## Feedback (GDD 9)

| Situação | Evento → apresentação |
|---|---|
| Agrupamento correto | `PiecesGrouped` → pulso violeta, segmentos numa moldura |
| Divisão desigual | `OperationRejected(NotDivisibleIntoWholeParts)` → máquina treme, mensagem de instabilidade |
| Equilíbrio incorreto | `BalanceTilted` → pratos e travessão inclinam |
| Transformação equivalente | `OperationAccepted` → pulso verde, balança continua nivelada |
| Operação inválida | `OperationRejected` → tremor, câmera balança, mensagem de consequência |

- **Dicas graduais** (`HintSystem`): H avança observação → direcionamento → orientação → demonstração (`demonstrationId`).
- **Sistema Eureka** (`EurekaTracker`): 3 erros seguidos na mesma situação → intervenção contextual (`hints.eureka`).
  Andar entre tentativas não zera a contagem; uma operação bem-sucedida zera.

## Progressão e economia (GDD 8 e 10)

- `RewardCalculator`: 1 fragmento por concluir, +1 sem dicas, +1 dentro de `efficiencyMoves`.
- `SkillRecord.Mastery`: resolver sem ajuda pesa mais; erros diluem; **não** usa tempo/movimentos (GDD 8.2).
  `-1` = "ainda não avaliada".
- `AdaptiveDifficulty.Advise`: sugere reforço (< 40%) ou desafio (> 85%).
- Save local em JSON (`JsonFileProgressStorage`), com escrita atômica.

## Como adicionar um mecanismo novo (exemplo: "Espelho")

1. `EntityKind.Mirror` + id `"mirror"` em `EntityKinds` (e flags padrão).
2. `MirrorState : MechanismState` com os dados (e `Clone()`).
3. `MirrorRule : MechanismRule` com `Interact` / `OnEntityEntered` / `Refresh` / `Operate`.
4. Registrar em `MechanismRegistry.CreateDefault()`.
5. Ler campos em `LevelBuilder.CreateMechanismState` e validar em `LevelValidator`.
6. Visual: caso em `ProceduralVisuals.Build` ou prefab em `VisualTheme.prefabs`.
7. Teste em `Assets/Tests/EditMode` e uma fase com `solution`.
