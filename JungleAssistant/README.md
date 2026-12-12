# Assistente de Jungle por Voz (League of Legends)

Assistente que fala com você durante a partida e responde a comandos de voz
em português. Foi feito para quem joga de jungle; as dicas extras são de Shaco,
mas funciona com qualquer campeão.

O que ele faz:

- **Timers dos seus campos e dos campos inimigos.** Você diz "fiz raptores" e ele
  avisa 15 s antes de nascerem de novo.
- **Rastreio do jungler inimigo.** Ele usa abates e objetivos da partida em que o
  jungler deles participou, mais o que você informar ("jungler inimigo top"). Com isso
  calcula quanto tempo ele leva para chegar em cada lado do mapa.
- **Timers de objetivos.** Dragão (incluindo o ancião), vastilarvas, arauto e barão, a
  partir dos eventos oficiais da partida, com aviso 60 s e 30 s antes.
- **Vantagem numérica.** Ele lê quem está morto e por quanto tempo no placar e calcula a
  janela de 5 contra 4, 5 contra 3 etc.
- **Feitiços inimigos.** Você diz "atirador sem flash"; ele calcula a volta (inclusive com
  Botas Ionianas) e avisa quando volta.
- **Decisão.** Ele junta tudo isso e fala frases como:
  *"Gank no bot: você tem cerca de 35 segundos. Caitlyn sem flash por 3 minutos e 50,
  jungler deles visto top."*
  ou *"Dragão está vivo. Você tem cerca de 50 segundos para fazer. 5 contra 3."*

## Como ele obtém as informações (e o que ele não faz)

Ele usa **somente**:

1. A **Live Client Data API**, um serviço oficial da Riot que o próprio jogo abre em
   `https://127.0.0.1:2999` durante a partida. Ela traz o que já aparece no placar (TAB):
   campeões, níveis, itens, feitiços, quem está morto e o tempo de renascimento, e os
   eventos (abates, dragões, barão…).
2. O **que você fala**.

Ele não lê a memória do jogo, não injeta nada e não vê o que está no fog. Por isso é
um programa separado, e não um script de GoS: scripts injetados são detectados pelo
Vanguard e dão banimento.

### Atenção à política da Riot

A Riot não proíbe a Live Client Data API, mas avalia com rigor apps que **ditam decisões**
ao jogador. Guias de conformidade (como o do Overwolf) dizem que timers de feitiços
inimigos não são permitidos em apps publicados, mesmo quando o jogador informa os dados.
Este programa roda só no seu PC e não é publicado. Mesmo assim, saiba do risco antes de
usar em ranqueada. Você pode desligar os timers de feitiço inimigo em `config.json`:

```json
"features": { "enemy_spell_timers": false }
```

## Instalação (Windows)

1. Instale o **Python 3.10 ou mais novo** ([python.org](https://www.python.org/downloads/)).
   Marque *"Add Python to PATH"*.
2. Dê dois cliques em **`instalar.bat`**.
3. Baixe o **modelo de voz em português** `vosk-model-small-pt-0.3` (cerca de 30 MB) em
   [alphacephei.com/vosk/models](https://alphacephei.com/vosk/models). Descompacte em
   `JungleAssistant\models\`. Deve ficar assim:
   `JungleAssistant\models\vosk-model-small-pt-0.3\am\...`
4. Para ele **falar em português**, instale a voz pt-BR do Windows: *Configurações → Hora
   e idioma → Fala → Adicionar vozes → Português (Brasil)*.
5. Dê dois cliques em **`iniciar.bat`**. Ele fica esperando a partida começar.

**Push-to-talk:** por padrão você **segura Caps Lock**, fala e solta. Para trocar a tecla
ou deixar sempre ouvindo, edite `config.json`:

```json
"voice": { "mode": "push_to_talk", "push_to_talk_key": "caps lock" }
```

Para deixar sempre ouvindo, use `"mode": "continuous"`.

Você também pode **digitar** os comandos na janela do programa (útil para testar).

## Comandos de voz

| Você fala | O que acontece |
|---|---|
| `fiz azul`, `raptores`, `limpei krugs` | Marca o seu campo como limpo agora |
| `azul inimigo`, `inimigo fez krugs` | Marca o campo inimigo e anota o jungler deles naquele lado |
| `roubei azul inimigo` | Marca o campo inimigo; foi você, então não conta como visão do jungler |
| `caranguejo de cima` / `caranguejo de baixo` | Timer do caranguejo |
| `mid sem flash`, `atirador sem flash`, `suporte usou curar` | Timer do feitiço inimigo |
| `Zed sem flash` | Também aceita o nome do campeão |
| `flash do mid voltou` | Cancela o timer |
| `jungler inimigo top` / `mid` / `bot` / `base` | Jungler inimigo visto ali |
| `jungler no meu azul`, `jungler no vermelho deles`, `jungler no dragão` | Visto perto desse campo ou objetivo |
| `o que eu faço`, `status`, `conselho` | Melhor jogada agora, com a janela de tempo |
| `dragão`, `barão`, `arauto`, `larvas` | Tempo do objetivo e chance de fazer |
| `tempos` | Seus campos vivos ou quando nascem |
| `feitiços` | Feitiços inimigos fora |
| `onde está o jungler` | Última informação do jungler deles |
| `repete`, `silêncio`, `pode falar` | Controle da voz |

Papéis aceitos: `top`, `jungler`, `mid`/`meio`, `atirador`/`adc`/`bot`, `suporte`/`sup`.

## Como a decisão é tomada

Para cada opção (gank em cada lane, cada objetivo, invasão, farm) o assistente dá uma nota:

- **Janela do jungler inimigo:** se ele está morto, vale o tempo de renascimento mais a
  caminhada desde a base. Se foi visto, vale o tempo de deslocamento menos o tempo desde
  que foi visto. Sem informação recente, ele assume que o jungler pode estar perto.
- **Vantagem numérica:** compara aliados e inimigos vivos e calcula até quando a vantagem
  dura.
- **Feitiços:** um inimigo sem flash na lane aumenta muito a nota do gank. Sem curar,
  barreira ou fantasma também conta.
- **Objetivo:** compara a janela com o tempo que seu time leva para matar o objetivo
  (`objective_kill_time` no config). Inimigos mortos na lane perto do objetivo também
  contam.
- **Seu nível:** com Shaco abaixo do nível 3 ele não recomenda gank.

Ele fala sozinho quando aparece uma boa oportunidade: o jungler deles morre, alguém
gasta flash, abre 5 contra 3 ou um objetivo está para nascer. Fora isso, avalia de novo
a cada 40 s.

## Ajustes (`config.json`)

- `timers`: nascimento e renascimento de campos e objetivos. **Confira no patch atual.**
  Esses valores mudam com frequência.
- `spell_cooldowns`: muda a recarga de um feitiço, por exemplo `{"flash": 300}`.
- `objective_kill_time`: quanto tempo seu time leva para fazer cada objetivo.
- `travel`: tempos de deslocamento entre lados do mapa.
- `alerts`: com quanto tempo de antecedência avisar e a nota mínima para ele falar
  sozinho.

Para criar dicas para outro campeão, edite `jgassist/profiles.py`.

## Testar sem abrir o jogo

`testar_simulador.bat` abre uma partida falsa (5x mais rápida) e liga o assistente nela.
Pelo terminal:

```
python -m jgassist.mock_server --speed 5
python -m jgassist --url http://127.0.0.1:2999/liveclientdata/allgamedata --no-mic
```

Testes automáticos: `python -m unittest discover -s tests`

## Limitações

- O jogo não diz onde o jungler inimigo está quando ele está no fog. O rastreio depende
  de abates, objetivos e do que você informar.
- Os timers de campo dependem de você dizer quando limpou. O jogo não informa isso.
- Ele ainda não tenta adivinhar a rota do jungler inimigo pelo farm (CS) ou pelo nível.
