# Parkour Isométrico (nome provisório)

Jogo de plataforma **2.5D em vista isométrica** com **parkour** e **puzzles**, feito na **Unity**.
O desenvolvimento acontece em etapas; este é o estado da **Etapa 1: protótipo jogável (greybox)**.

---

## Como abrir o projeto

Recomendado: **Unity 6 LTS** (6000.0.x). A Unity 2022.3 LTS também deve funcionar.

1. Abra o **Unity Hub** → **Add** → **Add project from disk** → selecione a pasta `ParkourIsometrico/`.
   Se o Hub perguntar a versão, escolha a Unity 6 instalada. Na primeira abertura a Unity cria
   `ProjectSettings/`, `Packages/` e os arquivos `.meta` sozinha.
2. Com o projeto aberto, vá no menu **ParkourIso → Gerar Fase de Teste**.
   Isso cria a cena `Assets/_Projeto/Cenas/FaseTeste.unity` com a fase inteira, o jogador, a câmera e a luz.
3. Aperte **Play**.

> **Alternativa:** crie um projeto novo no Hub (template *3D* ou *Universal 3D*) e copie a pasta
> `Assets/_Projeto` para dentro do `Assets` dele.

> **Importante para o Git:** depois da primeira abertura, faça commit das pastas `ProjectSettings/`,
> `Packages/` e de todos os arquivos `.meta`. O `.gitignore` já ignora o que não deve ser versionado (`Library/`, `Temp/`…).

Os controles funcionam com o **Input System novo** ou com o **Input Manager antigo**, sem configuração extra.

---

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
- `PushableBlock`: bloco empurrável **em grade** (estilo Sokoban). Cai se ficar sem chão e volta ao início se cair no vazio.
- Zonas: `Checkpoint`, `KillZone`, `LevelGoal`, `TutorialZone` (mostra dicas na tela).

### Fase de teste (gerada por `Scripts/Editor/TestLevelBuilder.cs`)
1. **Início**: movimento básico
2. **Plataformas**: pulos sobre buracos
3. **Beirada**: parede alta, só passa agarrando e subindo
4. **Chaminé**: subir com pulos de parede
5. **Teto baixo**: passar deslizando
6. **Puzzle de blocos**: empurrar 2 blocos até 2 placas para abrir o portão
7. **Alavanca**: liga a plataforma móvel que cruza o abismo até o **objetivo**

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
    │   ├── UI/         SimpleHUD (provisório)
    │   └── Editor/     TestLevelBuilder (gera a fase de teste)
    ├── Cenas/          (criada pelo gerador)
    └── Materiais/      (criada pelo gerador)
```

---

## Roteiro das próximas etapas (proposta)

- [x] **Etapa 1: Base jogável.** Controle de parkour, câmera isométrica, sistema de puzzles, fase de teste.
- [ ] **Etapa 2: Personagem e sensação.** Modelo e animações (Animator com corrida, pulo, agarrar, deslizar), partículas, sons, *camera shake*, sombra de "blob" para ajudar a ler a profundidade.
- [ ] **Etapa 3: Mais parkour.** Corrida na parede, *vault* em obstáculos baixos, mover-se pendurado na beirada, cordas/barras, impulso herdado das plataformas.
- [ ] **Etapa 4: Mais puzzles.** Espelhos e feixes de luz, interruptores com tempo, blocos de gelo que deslizam, peso e contrapeso, puzzles que usam a rotação da câmera.
- [ ] **Etapa 5: Estrutura de jogo.** Menu, pausa, seleção de fases, salvamento, colecionáveis, UI definitiva.
- [ ] **Etapa 6: Arte e fases finais.** Estilo visual (low-poly / toon shader), URP com pós-processamento, design das fases da campanha.

Ideias para decidir juntos: tema e história do mundo, nome do jogo, estilo de arte e público-alvo.
