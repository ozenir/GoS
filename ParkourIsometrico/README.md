# Parkour Isométrico (nome provisório)

Jogo de plataforma **2.5D em vista isométrica** com **parkour** e **puzzles**, feito na **Unity**.
O desenvolvimento acontece em etapas. Já estão prontas a **Etapa 1 (protótipo jogável)** e a **direção visual neon**.

---

## Como abrir o projeto

Recomendado: **Unity 6 LTS** (6000.0.x) com **URP** (Universal Render Pipeline). A URP é necessária para o
**bloom**, que faz o neon brilhar. Sem ela o jogo funciona, mas o visual fica bem mais apagado.

1. Abra o **Unity Hub** → **Add** → **Add project from disk** → selecione a pasta `ParkourIsometrico/`.
   Se o Hub perguntar a versão, escolha a Unity 6 instalada. Na primeira abertura a Unity cria
   `ProjectSettings/`, `Packages/` e os arquivos `.meta` sozinha.
2. **Ative a URP** (só na primeira vez):
   - **Window → Package Manager → Unity Registry →** instale **Universal RP**.
   - **Window → Rendering → Render Pipeline Converter →** escolha **Built-in to URP**, marque
     **Rendering Settings** e clique em **Initialize And Convert**. Isso cria e liga os assets da URP.
3. Menu **ParkourIso → Gerar Fase de Teste**. Ele cria a cena `Assets/_Projeto/Cenas/FaseTeste.unity` com a fase,
   o jogador, a câmera, as luzes, as partículas e o pós-processamento (bloom, vinheta, tonemapping).
4. Aperte **Play**.

> **Alternativa:** crie um projeto novo no Hub com o template **Universal 3D** (já vem com URP) e copie a pasta
> `Assets/_Projeto` para dentro do `Assets` dele. Depois é só seguir a partir do passo 3.

> Sempre que mudar algo no gerador ou trocar o pipeline, rode **Gerar Fase de Teste** de novo: os materiais são
> recriados com o shader certo (URP Lit ou Standard).

> **Importante para o Git:** depois da primeira abertura, faça commit das pastas `ProjectSettings/`,
> `Packages/` e de todos os arquivos `.meta`. O `.gitignore` já ignora o que não deve ser versionado (`Library/`, `Temp/`…).

Os controles funcionam com o **Input System novo** ou com o **Input Manager antigo**, sem configuração extra.

---

## Direção visual e linguagem de cores

Referência: ilhas de tiles flutuando num vazio escuro, elementos interativos em **neon com bloom**,
partículas suaves no ar e HUD minimalista. Cada cor significa uma coisa, então o jogador "lê" a fase pela cor:

| Cor | Significado |
|---|---|
| **Ciano** | Dá para agarrar ou escalar (bordas, guias da chaminé), plataformas móveis, cristais coletáveis |
| **Amarelo** | Atenção: exige uma ação de parkour (faixa de obstáculo baixo = deslizar) |
| **Violeta** | Barreira de energia (portões que um puzzle abre) |
| **Rosa / Laranja / Verde** | Pares de puzzle: o bloco só ativa a placa da **mesma cor** |
| **Dourado** | Objetivo da fase |

Os tiles do chão alternam dois tons, como um tabuleiro, para deixar a grade dos puzzles legível.
A paleta fica em `Scripts/Visual/NeonPalette.cs` e o brilho pulsante em `Scripts/Visual/NeonGlow.cs`.

## Controles

| Ação | Teclado | Gamepad |
|---|---|---|
| Mover | WASD / Setas | Analógico esquerdo |
| Pular (segure para ir mais alto) | Espaço | A |
| Deslizar / soltar da beirada | Ctrl ou C | B |
| Interagir | F | X |
| Girar câmera 90° | Q / E | LB / RB |
| Reiniciar sala (checkpoint + blocos) | R | Select |
| Mostrar/esconder controles | H | — |

---

## O que já existe (Etapa 1)

### Parkour (`Scripts/Jogador/PlayerController.cs`)
- **Corrida** com aceleração e desaceleração. O movimento segue o ângulo da câmera isométrica.
- **Pulo de altura variável**: soltar o botão corta a subida.
- **Coyote time** (dá para pular logo depois de sair da borda) e **buffer de pulo** (apertar um pouco antes de tocar o chão também conta).
- **Deslizar na parede** (segurando contra ela) e **pulo na parede**, que é o que permite subir chaminés.
- **Agarrar beirada** automaticamente. Depois, **subir** (Espaço ou para frente), **soltar** (Ctrl) ou **saltar para trás** (direcional para trás + Espaço).
- **Deslize no chão** para passar por baixo de obstáculos. Dá para pular no fim do deslize e manter o impulso.
- **Plataformas móveis** carregam o jogador.
- Pequeno efeito de *squash & stretch* no pulo e na aterrissagem.

Todos os valores (velocidade, altura do pulo, gravidade, tempos…) ficam expostos no Inspector para ajuste fino.

### Câmera (`Scripts/Camera/IsometricCamera.cs`)
- Ortográfica e isométrica, segue o jogador com suavização.
- Gira em passos de 90°, para olhar os puzzles por outro ângulo.

### Puzzles (`Scripts/Puzzle/`)
Os puzzles usam um sistema simples de **fontes de sinal → alvos**:

| Fontes (`SignalSource`) | Alvos (`Activatable`) |
|---|---|
| `PressurePlate`: liga com o jogador ou um bloco em cima (opção de travar ligada) | `Door`: desliza para abrir |
| `Lever`: o jogador liga e desliga com F | `MovingPlatform`: patrulha entre pontos, ou alterna entre 2 posições |

- Cada alvo pode exigir **qualquer** fonte (`Any`) ou **todas** (`All`), e pode ser **invertido**.
- Para conectar, arraste o alvo para a lista **Targets** da fonte no Inspector. Linhas de *gizmo* mostram as conexões na cena.
- `PushableBlock`: bloco empurrável **em grade** (estilo Sokoban), com **cor**. Cai se ficar sem chão e volta ao início se cair no vazio.
- `PressurePlate` com cor só aceita blocos da mesma cor ("Qualquer" aceita todos).
- `Crystal`: coletável. O HUD mostra coletados/total, tempo e **movimentos** (empurrões de bloco).
- Zonas: `Checkpoint`, `KillZone`, `LevelGoal`, `TutorialZone` (mostra dicas na tela).

### Fase de teste (gerada por `Scripts/Editor/TestLevelBuilder.cs`)
1. **Início**: movimento básico
2. **Plataformas**: pulos sobre buracos
3. **Beirada**: parede alta, só passa agarrando e subindo
4. **Chaminé**: subir com pulos de parede
5. **Teto baixo**: passar deslizando
6. **Puzzle de cores**: os blocos rosa e laranja começam do lado errado; é preciso abrir caminho e levar cada um à placa da mesma cor
7. **Alavanca**: liga a plataforma móvel que cruza o abismo até o **objetivo**

São 6 cristais escondidos em pontos que pedem um movimento a mais: no meio da chaminé, dentro do túnel, sobre o abismo…

---

## Estrutura de pastas

```
ParkourIsometrico/
└── Assets/_Projeto/
    ├── Scripts/
    │   ├── Core/       GameInput, GameEvents, utilitários
    │   ├── Jogador/    PlayerController
    │   ├── Camera/     IsometricCamera
    │   ├── Puzzle/     placas, alavancas, portas, plataformas, blocos, zonas
    │   ├── Visual/     NeonPalette, NeonGlow
    │   ├── UI/         SimpleHUD (provisório)
    │   └── Editor/     TestLevelBuilder (gera a fase), NeonPostProcessing (bloom na URP)
    ├── Cenas/          (criada pelo gerador)
    ├── Materiais/      (criada pelo gerador)
    ├── Texturas/       (criada pelo gerador)
    └── Configuracoes/  (perfil de pós-processamento, criado pelo gerador)
```

---

## Roteiro das próximas etapas (proposta)

- [x] **Etapa 1: Base jogável.** Controle de parkour, câmera isométrica, sistema de puzzles, fase de teste.
- [x] **Direção visual.** Visual neon, tiles em grade, puzzles por cor, cristais, partículas, bloom e HUD no novo estilo.
- [ ] **Etapa 2: Personagem e sensação.** Modelo e animações (Animator com corrida, pulo, agarrar, deslizar), partículas, sons, *camera shake*, sombra de "blob" para ajudar a ler a profundidade.
- [ ] **Etapa 3: Mais parkour.** Corrida na parede, *vault* em obstáculos baixos, mover-se pendurado na beirada, cordas/barras, impulso herdado das plataformas.
- [ ] **Etapa 4: Mais puzzles.** Espelhos e feixes de luz, interruptores com tempo, blocos de gelo que deslizam, peso e contrapeso, puzzles que usam a rotação da câmera.
- [ ] **Etapa 5: Estrutura de jogo.** Menu, pausa, seleção de fases, salvamento, colecionáveis, UI definitiva.
- [ ] **Etapa 6: Arte e fases finais.** Estilo visual (low-poly / toon shader), URP com pós-processamento, design das fases da campanha.

Ideias para decidir juntos: tema e história do mundo, nome do jogo, estilo de arte e público-alvo.
