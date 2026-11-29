# Design de Fases: formato JSON

Cada fase é um arquivo em `Assets/Data/Levels/<levelId>.json`. O JSON é a **fonte da verdade**:
é versionado, validado pelo `LevelValidator` e **resolvido automaticamente nos testes** pela `solution`.

## Estrutura

```jsonc
{
  "schemaVersion": 1,
  "levelId": "world01_level07",          // único
  "name": "A Câmara dos Dois Núcleos",
  "worldId": "world01",                  // agrupa no catálogo (world01 = The Beginning)
  "order": 7,                            // ordem dentro do mundo
  "objective": "A porta exige energia…", // área A da interface (curto, sem notação)
  "board": { "width": 9, "height": 9, "rows": [ "####D####", "#...V...#", ... ] },
  "inventorySlots": 8,
  "relation": "2x + 4 = 12",             // relação interna: validada contra hiddenValues
  "hiddenValues": [ { "variable": "x", "value": "4" } ],
  "legend":   [ { "symbol": "X", "entity": { "type": "unknown_core", "variable": "x" } } ],
  "entities": [ { "type": "balance", "tag": "equilibrador", "x": 4, "y": 2, ... } ],
  "goals":    [ { "type": "open_gate", "target": "porta" } ],
  "rules":    { "allowedOperations": ["remove_equal_amount", "divide_both_sides"], "allowDrag": false, "chainPush": false },
  "hints":    { "steps": ["Observação", "Direcionamento", "Orientação"], "eureka": "…", "demonstrationId": "…" },
  "efficiencyMoves": 42,                 // 3º fragmento (0 = desativado)
  "skills": ["equivalence", "inverse_operations"],
  "solution": ["FACE:U", "I", "R2", "OP:equilibrador:remove_equal_amount:4", "VAL:trava:4"]
}
```

## Layout (`board.rows`)

- Uma string por linha, **de cima para baixo**. Coordenadas: `x` cresce para a direita, `y` para baixo.
- `#` parede · `.` piso · espaço ou `_` vazio (abismo).
- Qualquer outro caractere = piso **+** a entidade definida em `legend` para aquele símbolo.
- Um símbolo fora da legenda é aceito como **marcador visual** se houver uma entidade explícita em `entities` naquela célula
  (ex.: `=` marcando onde está o equilibrador).

## Tipos de entidade (`type`)

| type | Campos usados | Observações |
|---|---|---|
| `player` | `facing` (`U/D/L/R`) | exatamente 1 por fase |
| `unknown_core` | `variable` | núcleos com a mesma variável compartilham o valor oculto |
| `unit` | `value` (`"1"`, `"-1"`, `"3"`) | constante; negativas têm visual próprio |
| `group` | `value` (`"2x"`, `"x + 2"`), `cells` | estrutura pré-agrupada; `cells` = ocupação multi-célula |
| `block` | — | empurrável, sem valor |
| `fragment` / `key` / `artifact` | `tag` | coletados ao passar por cima |
| `plate` | `tag` | placa de pressão (ativa com peça/jogador em cima) |
| `gate` | `tag`, `condition`, `startsOpen` | ver condições abaixo |
| `value_lock` | `tag`, `variable` | recebe o valor descoberto; só aceita se a incógnita foi **revelada por sequência válida** |
| `balance` | `tag`, `leftPan`, `rightPan`, `leftCounterweight`, `rightCounterweight` | pratos = listas de células; contrapeso = expressão fixa |
| `grouper` | `tag`, `zone` (≥ 2 células) | une termos semelhantes da zona; com uma estrutura só, separa |
| `divider` | `tag`, `inputs[0]`, `outputs` (N ≥ 2) | reparte em N partes iguais com peças inteiras |
| `multiplier` | `tag`, `inputs[0]`, `outputs[0]`, `factor` | replica a estrutura inteira |
| `portal` | `transform` | `negate`, `add:<expr>`, `scale:<racional>` |

## Condições de porta (`condition`)

Separadas por `;` (todas precisam valer):
`revealed:x` · `solved:<tag>` · `activated:<tag>` · `plates` (todas) · `plate:<tag>` · `key:<tag>` (abre ao interagir, consome a chave) ·
`sequence:a,b,c` (mecanismos ativados nesta ordem).

## Objetivos (`goals`)

`open_gate` (target = tag) · `reveal` (target = variável) · `solve_lock` (target = tag) · `reach` (`x`,`y`).

## Operações (`rules.allowedOperations`)

`remove_equal_amount`, `add_equal_amount`, `divide_both_sides`, `multiply_both_sides`, `swap_sides`,
`remove_from_one_side`, `divide_one_side` (existem para o jogador **tentar** e receber a rejeição explicada),
`group`, `split`, `divide`, `multiply`. Lista vazia = tudo permitido.

## Equilibrador: como funciona

1. O jogador coloca peças nos pratos (empurrando ou soltando do inventário). A balança **inclina** conforme os valores ocultos.
2. **Interagir** com ela equilibrada → **sela** (peças ficam presas, borda verde).
3. Interagir de novo abre o painel de operações. Só transformações que **preservam a equivalência** são aceitas
   (validadas pelo `EquivalenceValidator`). Retirar de um lado só é rejeitado e conta para o Sistema Eureka.
4. Peças retiradas vão para a bandeja do mecanismo (recursos nunca são destruídos).
5. Quando um lado vira a incógnita isolada (`x = 4`), ela é **revelada**: os núcleos passam a mostrar o valor como pontos.

## Solução de referência (`solution`)

Mini-linguagem usada pelos testes automáticos (e útil para reproduzir bugs):

| Passo | Significado |
|---|---|
| `U` `D` `L` `R` / `R3` | mover (3 vezes) |
| `FACE:L` | apenas virar |
| `I` / `I:2` | interagir (com o espaço 2 selecionado) |
| `DROP:3` | soltar o espaço 3 à frente |
| `COMBINE:1,2` | unir espaços 1 e 2 |
| `OP:<tag>:<operação>:<arg>` | operação num mecanismo (ex.: `OP:equilibrador:divide_both_sides:2`) |
| `VAL:<tag>:<valor>` | inserir valor num `value_lock` |
| `UNDO` / `RESTART` | desfazer / reiniciar |

Espaços do inventário começam em **1** no script (como no teclado).

## Checklist de uma fase nova

- [ ] 4 componentes do GDD: objetivo, recursos, restrições, condição de conclusão
- [ ] `relation` + `hiddenValues` coerentes (o validador confere)
- [ ] dicas graduais (1 observação, 2 direcionamento, 3 orientação) + `eureka`
- [ ] `solution` que conclui a fase (vira teste automático)
- [ ] `efficiencyMoves` ≥ movimentos da solução
- [ ] `skills` treinadas (alimentam o perfil de domínio)
- [ ] Sem notação algébrica visível ao jogador (textos falam de objetos, não de "x")

## Mundo 01 "The Beginning": mapa das fases

Curva: cada fase apresenta **uma** ideia nova; a 07 (referência do GDD) é o primeiro pico, e a 15 junta tudo.
Os testes em `ShippedLevelsTests` também conferem que algumas lições não têm atalho (ex.: a 10 rejeita juntar os 5 cristais).

| # | Nome | Ideia nova | Relação interna |
|---|---|---|---|
| 01 | Primeiros Passos | empurrar bloco até a placa | — |
| 02 | Iguais se Reconhecem | agrupador une núcleos iguais | — |
| 03 | Carregar e Soltar | pegar/soltar (cristais presos em cantos), 3 placas | — |
| 04 | Nem Todos São Iguais | símbolos diferentes não se agrupam | — |
| 05 | O Prato Mais Pesado | balança compara e revela ao nivelar | x = 3 |
| 06 | O Símbolo Certo | trava de valor; escolher o núcleo do símbolo pedido | y = 4 |
| 07 | A Câmara dos Dois Núcleos | retirar dos dois lados e dividir | 2x + 4 = 12 |
| 08 | Dois por Um | quantidade de peças ≠ valor | y = 2x |
| 09 | Juntar para Levar | combinar no inventário (2 espaços, prato de 1 célula) | x = 4 |
| 10 | Partes Iguais | divisor: só reparte o que divide igualmente | — |
| 11 | O Que Sobra | contrapeso fixo; retirar o que sobra | x + 2 = 5 |
| 12 | A Engrenagem que Repete | multiplicador copia o conjunto inteiro | x = 6 |
| 13 | O Anel que Dobra | portal transforma o que atravessa | x = 4 |
| 14 | Três Iguais | dividir os dois lados por 3 | 3x = 9 |
| 15 | O Arquivo se Abre | síntese: passagem por placa + montar + retirar + dividir | 2x + 3 = 11 |
