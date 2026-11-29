# Arquitetura

## Princípios

1. **Regras sem Unity.** Toda regra (álgebra, movimento, mecanismos, vitória) vive em C# puro
   (`HiddenVariable.Algebra` e `HiddenVariable.Gameplay`, com `noEngineReferences: true`).
   A Unity só **apresenta** (Views, UI, áudio) e **lê a entrada**. Resultado: tudo é testável em milissegundos,
   inclusive fora da Unity e no CI.
2. **Orientado a dados.** Fases são JSON (`LevelData`). Nenhum número de fase está no código (GDD 12.4 / 18).
3. **Estado clonável → desfazer sem bugs.** `WorldState` é clonado a cada passo. Desfazer/reiniciar/salvar
   não podem gerar estados inconsistentes (critério "Estabilidade" do GDD 16).
4. **Comandos transacionais.** Cada ação roda sobre uma cópia do estado; se não for aplicada, a cópia é descartada.
5. **Eventos para a apresentação.** A simulação emite `GameEvent`s; a camada Unity reage (animações, sons, toasts).

## Assemblies

| Assembly | Pasta | Depende de | Papel |
|---|---|---|---|
| `HiddenVariable.Algebra` | `Scripts/Algebra` | — | AlgebraSystem: `Rational`, `Monomial`, `Polynomial` (forma normal), `Expr` (AST), parser, `Equation`, operações e `EquivalenceValidator` |
| `HiddenVariable.Gameplay` | `Scripts/Gameplay` | Algebra | Simulação: Board, Entities, Mechanisms, Inventory, Commands, Session, Levels, Progression, Feedback |
| `HiddenVariable.Runtime` | `Scripts/Runtime` | ambos + Input System | Views 3D, câmera, HUD (UI Toolkit), menus, persistência JSON, áudio, configuração |
| `HiddenVariable.Editor` | `Scripts/Editor` | todos + URP | Setup automático, Editor de Fases, inspetores |
| `HiddenVariable.Tests.EditMode` | `Tests/EditMode` | Algebra, Gameplay | Testes NUnit |

## Módulos do GDD (12.2) → código

| Módulo do GDD | Onde está |
|---|---|
| BoardSystem | `Gameplay/Board` (`BoardGrid`, `GridPos`, `Movement`) + `Runtime/Board` (`BoardView`, `GridSpace`, `CameraRig`) |
| PieceSystem | `Gameplay/Entities` (`Entity`, `EntityKind`, flags) + `Runtime/Pieces` (`EntityView`, `ProceduralVisuals`) |
| AlgebraSystem | `Algebra/*` |
| InventorySystem | `Gameplay/Inventory` + área C do `HudView` |
| PuzzleSystem | `Gameplay/Levels` (`LevelData`, `LevelBuilder`, `LevelValidator`), `Gameplay/Session` (`GameSession`, `GoalEvaluator`), `Runtime/Puzzles` (`GameplayController`, `LevelDefinition`, `LevelCatalog`) |
| ProgressionSystem | `Gameplay/Progression` (perfil de domínio, recompensas, dificuldade adaptativa) + `Runtime/Progression` (save JSON) |
| FeedbackSystem | `Gameplay/Feedback` (`HintSystem`, `EurekaTracker`) + `Runtime/Feedback` (áudio, textos) + toasts do HUD |

## Fluxo de um passo

```
Teclado/Mouse ─► InputReader ─► GameplayController ─► IGameCommand
                                                        │
                       GameSession.Execute(cmd) ◄───────┘
                         1. clona WorldState
                         2. cmd.Execute(ctx)  ──► Movement / MechanismRule / AlgebraSystem
                         3. aplicado? empilha snapshot (desfazer), Refresh dos mecanismos, checa objetivos
                         4. erros → Stats + EurekaTracker
                         5. EventsRaised(eventos)
                                │
       GameplayController.OnEvents ─► EntityView (anima) · HudView (toasts/painéis) · AudioService
```

## Pontos de extensão

- **Novo mecanismo:** `MechanismState` (dados) + `MechanismRule` (comportamento) + registrar em
  `MechanismRegistry.CreateDefault()` + tipo em `EntityKinds` + leitura em `LevelBuilder`/`LevelValidator`
  + visual em `ProceduralVisuals` (ou prefab no `VisualTheme`). Ver `Mechanics.md`.
- **Nova operação algébrica:** subclasse de `EquationOperation` (só calcula o resultado; a validação de
  equivalência já é genérica) + id em `OperationIds`.
- **Frações / coeficientes racionais (Mundo 05):** já suportado por `Rational`; use `DivideBothSides(d, requireWholeParts:false)`.
- **Múltiplas variáveis / incógnitas nos dois lados:** já suportado (`Polynomial` multivariável; ver testes).
- **Toque/mobile:** implementar outra leitura em `InputReader` — o resto não muda.
- **Painel docente (futuro):** `PlayerProgress.skills` já registra tentativas, erros, dicas e resolução sem ajuda.
- **Localização:** `Strings` centraliza os textos (troque pelo pacote Localization quando quiser).
- **Arte final:** `VisualTheme.prefabs` substitui placeholders por tipo, sem mudar código.

## Convenções

- Coordenadas da grade: **x → direita, y → para baixo** (igual às linhas do JSON). `GridSpace` converte para o mundo 3D.
- Texto da UI e comentários em português; identificadores em inglês.
- C# 9 / .NET Standard 2.1 (limites da Unity). Sem `record`, sem `init`, sem namespaces de arquivo.
