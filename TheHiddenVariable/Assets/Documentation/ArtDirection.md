# Direção de Arte (referências visuais)

Síntese das imagens de referência enviadas para o projeto, traduzida em regras práticas.

## O que as referências têm em comum

1. **Tabuleiro 3D estilizado visto de cima, inclinado** (≈ 55–65°), com perspectiva suave ou isométrica.
   O tabuleiro é uma "ilha"/plataforma bem delimitada sobre um fundo que não compete com ele.
2. **Blocos chanfrados e robustos** formando paredes e bordas: low-poly, cantos arredondados, leitura imediata da grade.
3. **Piso em xadrez sutil** (dois tons próximos), para contar células sem esforço.
4. **Objetos ativos brilham** (emissão + bloom): cristais, símbolos, setas, anéis. O inativo é fosco e escuro.
5. **Símbolos dentro das peças** (losangos, setas, ícones) e **cores fortes saturadas** sobre base neutra/escura.
6. **Ambientação de moldura**: natureza estilizada (grama, flores, troncos) **ou** noite/neon (partículas, água escura, néon).
   Para The Archive: câmaras de pedra antiga com circuitos luminosos, ou seja, a mistura das duas.
7. **Indicadores no chão**: setas/chevrons e círculos concêntricos mostram direção e áreas de efeito.

## Como isso já está no projeto

| Referência | Implementação atual (placeholder) | Onde ajustar |
|---|---|---|
| Câmera inclinada | `CameraRig` (pitch 58°, FOV 30, enquadra o tabuleiro todo) | `GameConfig ▸ camera` (pitch/yaw/ortográfica) |
| Fundo escuro, sem competir | `VisualTheme.background` azul-noite | `VisualTheme` |
| Piso xadrez | `floorA` / `floorB` | `VisualTheme` |
| Paredes em bloco com aresta luminosa | `BoardView` (bloco + borda emissiva) | `wall`, `wallEdge`, `wallHeight` |
| Brilho em objetos ativos | materiais emissivos + **Bloom/Tonemapping ACES/Vinheta** (Volume da cena Gameplay) | `Settings/GameplayVolumeProfile` |
| Símbolo na peça | losango luminoso no topo do núcleo; cristal laranja na unidade; aro na negativa | `ProceduralVisuals` |
| Marcações de área no chão | pratos/zonas iluminados no piso | `BoardView.BuildZones` |
| Paleta do GDD | azul / laranja / violeta / verde | `VisualTheme` |

## Para a arte final

- Modele cada peça/mecanismo como **prefab** e associe em `VisualTheme ▸ prefabs` (por `EntityKind`); o placeholder some.
  Mantenha o pivô na **base, centro da célula**; 1 unidade = 1 célula.
- Partes animadas por nome (se quiser manter as animações prontas): `Door` (porta), `Pan_Left`/`Pan_Right`/`Beam` (balança), `Glow` (brilho de estado).
- Silhuetas distintas por tipo (não só cor). Teste em escala de cinza.
- Emissão moderada (bloom com threshold ~0.95): brilho comunica **estado**, não decoração.
- Moldura do cenário fora da área jogável (pode ser um prefab "Environment" por mundo).
- Animações curtas (0,1–0,4 s), que explicam consequências (balança inclina, máquina treme, peças se conectam).
