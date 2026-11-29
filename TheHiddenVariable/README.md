# THE HIDDEN VARIABLE

Puzzle estratégico de tabuleiro em que a álgebra está **no sistema que governa o jogo**, e não na aparência de uma prova.
Projeto **Unity 6.3 LTS + C# + URP**, organizado conforme o GDD v1.0.

> Estado atual: **esqueleto completo e jogável**. Motor algébrico, regras de tabuleiro, mecanismos, inventário,
> desfazer/reiniciar, dicas, Sistema Eureka, progressão/salvamento, interface (áreas A–E), menus, editor de fases,
> setup automático e testes automatizados. A arte é procedural (placeholders) e já segue a paleta do GDD.

---

## 1. Rodando no Mac (passo a passo)

Sim, o projeto roda na Unity para macOS (Apple Silicon ou Intel). E dá para gerar o build de **Windows** (plataforma inicial do GDD) direto do Mac.

1. **Instale o Unity Hub**: <https://unity.com/download>.
2. No Hub, vá em **Installs → Install Editor** e escolha **Unity 6.3 LTS** (versão `6000.3.x`).
   Marque os módulos:
   - **Mac Build Support** (já vem com o editor no Mac);
   - **Windows Build Support (Mono)**: para gerar o `.exe` a partir do Mac.
     *(O backend IL2CPP para Windows exige uma máquina Windows. Com Mono funciona normalmente do Mac.)*
3. **IDE para C#**: VS Code com as extensões *C# Dev Kit* + *Unity*, ou JetBrains Rider (gratuito para uso não comercial).
   (O Visual Studio for Mac foi descontinuado.) Depois, na Unity: *Settings → External Tools → External Script Editor*.
4. Clone o repositório e, no Hub, use **Add → Add project from disk** apontando para a pasta `TheHiddenVariable/`.
   Se o Hub avisar de versão diferente (ex.: `6000.3.5f1`), aceite abrir com a sua 6.3 instalada.
5. Na primeira abertura a Unity baixa os pacotes (URP, Input System…). Se aparecer o aviso
   *"enable the backends for the new Input System?"*, clique **Yes** (a Unity reinicia).
6. No menu da Unity: **Tools ▸ The Hidden Variable ▸ Configurar Projeto (Setup)**.
   Ele cria (sem sobrescrever nada): pipeline URP, materiais, UI Toolkit, tema visual, catálogo de fases, `GameConfig`,
   as cenas `MainMenu`/`LevelSelect`/`Gameplay` e as Build Settings.
7. Abra `Assets/Scenes/MainMenu.unity` e aperte **Play**.
8. **Faça commit dos arquivos `.meta`** que a Unity gerou na primeira abertura (eles guardam os IDs dos assets).

### Build para Windows a partir do Mac
*File → Build Profiles → Windows → Switch Platform → Build.* (Scripting Backend: Mono.)

---

## 2. Controles (GDD 11.1)

| Entrada | Ação |
|---|---|
| WASD / setas | Mover (vira e anda; empurra peças) |
| Shift + direção | Só virar (para interagir sem empurrar) |
| Espaço / Enter | Interagir: mecanismo à frente → pegar peça → soltar item selecionado |
| 1–8 | Selecionar espaço do inventário (selecionar dois compatíveis os **une**) |
| Clique / arrastar | Selecionar peça / arrastar (quando a fase permite) |
| Z | Desfazer · **R** Reiniciar · **H** Dica · **Esc** Menu |

---

## 3. Estrutura

```
TheHiddenVariable/
├─ Assets/
│  ├─ Art/            Environments · Pieces · Materials · Animations
│  ├─ Audio/          AudioLibrary (efeitos por "cue")
│  ├─ Data/
│  │  ├─ Levels/      *.json (FONTE DA VERDADE das fases) + Definitions/ (ScriptableObjects gerados)
│  │  ├─ Pieces/ Operations/ Worlds/ (LevelCatalog)
│  ├─ Prefabs/        Board · Pieces · Machines (arte final substitui os placeholders)
│  ├─ Scenes/         MainMenu · LevelSelect · Gameplay (criadas pelo Setup)
│  ├─ Scripts/
│  │  ├─ Algebra/     AlgebraSystem — C# puro, sem Unity (AST, forma normal, equivalência)
│  │  ├─ Gameplay/    Simulação — C# puro: Board, Entities, Mechanisms, Inventory, Commands,
│  │  │               Session (desfazer), Levels (dados/validação), Progression, Feedback
│  │  ├─ Runtime/     Camada Unity: Core, Board, Pieces, Puzzles, Progression, Feedback, UI, Art
│  │  └─ Editor/      Setup automático, Editor de Fases, inspetores
│  ├─ Settings/       URP, UI (USS/TSS/PanelSettings), VisualTheme, Resources/GameConfig
│  ├─ Tests/EditMode/ Testes NUnit (rodam na Unity e fora dela)
│  └─ Documentation/  GDD.md · Architecture.md · Mechanics.md · LevelDesign.md · ArtDirection.md
├─ Packages/manifest.json
├─ ProjectSettings/   (a Unity completa na primeira abertura)
└─ Tools/LogicTests/  Projeto .NET que compila o MESMO código de Algebra/Gameplay e roda os testes
```

Detalhes em [`Assets/Documentation/Architecture.md`](Assets/Documentation/Architecture.md).

---

## 4. Testes

**Na Unity:** *Window → General → Test Runner → EditMode → Run All.*

**Sem a Unity** (terminal, Mac/Linux/Windows, requer .NET 8 SDK):
```bash
dotnet test TheHiddenVariable/Tools/LogicTests/Tests
```
Cobre a tabela de testes do motor algébrico do GDD, regras de movimento, inventário, mecanismos, desfazer,
Eureka, recompensas e **todas as fases em `Assets/Data/Levels`** (validadas e resolvidas pela solução de referência).
O GitHub Actions roda isso a cada push (`.github/workflows/hidden-variable-tests.yml`).

---

## 5. Criando fases

- **Editor visual:** *Tools ▸ The Hidden Variable ▸ Editor de Fases* (pintar grade, colocar peças/mecanismos,
  marcar zonas, validar, **▶ Testar** em Play Mode, salvar JSON).
- **Direto no JSON:** veja [`LevelDesign.md`](Assets/Documentation/LevelDesign.md).
- Depois de salvar: *Tools ▸ The Hidden Variable ▸ Reimportar Fases* (atualiza o catálogo).
- *Validar Todas as Fases* confere estrutura, consistência algébrica e a solução de referência.

Fases de exemplo: `01 Primeiros Passos` (empurrar/placa), `02 Iguais se Reconhecem` (agrupador),
`07 A Câmara dos Dois Núcleos` (equilibrador, 2x + 4 = 12, exatamente como no GDD).

---

## 6. Próximos passos sugeridos (plano do GDD, seção 15)

1. ✅ Protótipo de movimentação · ✅ manipulação · ✅ motor algébrico (base pronta)
2. **Design das 15 fases do Mundo 01** (use o Editor de Fases; cada fase com `solution` vira teste automático)
3. **Arte e áudio**: trocar placeholders por prefabs no `VisualTheme` e preencher o `AudioLibrary`
4. Decisões a fixar (GDD 17): perspectiva final (ajuste em `GameConfig ▸ camera`), narrativa ambiental
5. Testes com estudantes (os dados de domínio já são registrados em `progress.json`)
