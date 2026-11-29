# Contexto do projeto (lido automaticamente a cada sessão)

Repo `ozenir/GoS`: os arquivos `.lua` na raiz são legados e NÃO têm relação com o jogo. Ignore-os.
O projeto ativo é **THE HIDDEN VARIABLE** em `TheHiddenVariable/` (Unity 6.3 LTS + C# + URP, puzzle de tabuleiro que ensina álgebra sem parecer exercício).
O usuário fala português e desenvolve no **Mac**. Build alvo: Windows (Mono).

## Leia só o tópico necessário (economia de tokens)
| Preciso de… | Arquivo |
|---|---|
| Visão/regras do jogo (GDD resumido) | `TheHiddenVariable/Assets/Documentation/GDD.md` |
| Arquitetura, assemblies, fluxo, extensões | `TheHiddenVariable/Assets/Documentation/Architecture.md` |
| Regras de cada mecânica + como criar uma nova | `TheHiddenVariable/Assets/Documentation/Mechanics.md` |
| **Criar/editar fases** (formato JSON, legenda, condições, script `solution`) | `TheHiddenVariable/Assets/Documentation/LevelDesign.md` |
| Visual/arte (referências do usuário) | `TheHiddenVariable/Assets/Documentation/ArtDirection.md` |
| Setup no Mac, controles, testes | `TheHiddenVariable/README.md` |
Não releia o PDF do GDD: o `GDD.md` já o resume.

## Mapa rápido do código
- `Assets/Scripts/Algebra/`: motor algébrico em C# puro (Rational, Polynomial, Expr/AST, ExpressionParser, Equation, EquationOperations, EquivalenceValidator).
- `Assets/Scripts/Gameplay/`: simulação em C# puro (Board, Entities, Mechanisms/*Rule, Inventory, Commands, Session/GameSession, Levels/LevelData+Validator+Builder+SolutionScript, Progression, Feedback).
- `Assets/Scripts/Runtime/`: camada Unity (GameplayController, EntityView, ProceduralVisuals, HudView, InputReader, GameConfig, VisualTheme…).
- `Assets/Scripts/Editor/`: ProjectSetup (menu Tools ▸ The Hidden Variable) e LevelEditorWindow.
- `Assets/Data/Levels/*.json`: fases (fonte da verdade). `Assets/Tests/EditMode/`: testes NUnit.

## Regras de trabalho
- Regras de jogo só em Algebra/Gameplay (sem `UnityEngine`). A camada Unity apenas apresenta.
- C# 9 / netstandard2.1: sem `record`, sem `init`, sem namespace de arquivo. ScriptableObject/MonoBehaviour precisa ficar em arquivo com o mesmo nome da classe.
- Grade: x para a direita, **y para baixo** (linha 0 do JSON = topo).
- Toda fase nova precisa ter `solution`. Rodar os testes:
  `dotnet test TheHiddenVariable/Tools/LogicTests/Tests` (instale com `apt-get install -y dotnet-sdk-8.0` se faltar).
  Para descobrir os movimentos, rode com `--logger "console;verbosity=detailed"` e filtre por "movimentos".
- Ao mudar o código Unity, conferir se compila (não há editor Unity aqui).

## Estado atual (atualize ao fim de cada etapa)
- ✅ Esqueleto completo, 83 testes passando, PR em rascunho #3 (branch `claude/dreamy-hopper-g43kun`).
- ⏳ Ainda não aberto na Unity real (o usuário vai rodar o Setup no Mac).
- ✅ Mundo 01 completo: 15 fases com `solution` (mapa em `LevelDesign.md`, seção "Mundo 01").
- **Próximo:** testar as fases na Unity real (Setup ▸ reimportar fases) e ajustar ritmo/dicas; depois Mundo 02 "The Assembly".

## Decisões tomadas
- Câmera 2.5D inclinada (configurável em GameConfig). UI Toolkit. O JSON é a fonte da verdade, e o LevelDefinition (SO) só o embrulha.
- Balança: equilibrar → selar (interagir) → operações nos dois lados. Retirar de um lado só é rejeitado.
- A trava de valor exige a incógnita revelada por sequência válida (não aceita chute).
- Eureka: 3 erros seguidos na mesma situação. Andar não zera a contagem; só uma operação bem-sucedida zera.
