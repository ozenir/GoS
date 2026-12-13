# Assistente de Jungle por Voz (League of Legends)

Assistente que fala com você durante a partida, responde a comandos de voz em
português e cruza tudo o que o jogo mostra para orientar o jungler. As dicas
extras são de Shaco, mas ele funciona com qualquer campeão.

## Instalação no Windows (um comando)

Abra o **PowerShell** (tecla Windows, digite `powershell`, Enter) e cole:

```powershell
irm https://raw.githubusercontent.com/ozenir/GoS/claude/admiring-hopper-d00qjw/JungleAssistant/windows/instalar.ps1 | iex
```

O instalador:

1. instala o Python 3.12 pelo winget, se ele não existir no PC;
2. baixa o assistente para `%LOCALAPPDATA%\AssistenteJungle`;
3. instala as bibliotecas num ambiente isolado;
4. baixa o modelo de voz em português;
5. cria dois atalhos na Área de Trabalho: **Assistente Jungle** e **Calibrar Minimapa**.

**Atualização automática:** toda vez que você abre o atalho *Assistente Jungle*, ele
consulta o GitHub. Se houver versão nova, mostra o que mudou e pergunta se quer
atualizar. Seus arquivos (`config.json`, calibração, modelo de voz) são mantidos.

Depois de instalar:

1. No LoL, use **Vídeo → Modo de janela: Sem bordas**. Em tela cheia exclusiva o
   Windows não deixa capturar a tela.
2. Para ouvir em português: *Configurações do Windows → Hora e idioma → Fala →
   Adicionar vozes → Português (Brasil)*.
3. Abra **Assistente Jungle**. Abre a janela do assistente (sem tela preta de console).
4. Na primeira partida (a ferramenta de prática serve), vá na aba **Minimapa** e clique
   em **Calibrar automático**, ou diga *"calibrar minimapa"*. Refaça se mudar a
   resolução ou a escala do minimapa.
5. **Segure Caps Lock para falar** (a tecla pode ser trocada na janela).

## A janela do assistente

Tema escuro, menu lateral e páginas compactas.

- **Menu lateral**: as páginas, o estado de cada parte (partida, voz, microfone, visão;
  verde = ok, amarelo = atenção, vermelho = problema; clique para ir à página certa) e o
  botão **LIGADO / PAUSADO**. Pausado, ele não fala nada e só escuta os comandos de
  configuração. Também por voz: *"pausar"* e *"continuar"*.
- **Painel**: relógio da partida, cartão do jungler inimigo (último local visto),
  atalhos (*O que faço?*, *Tempos*, *Feitiços*...), **Testar voz**, o registro de tudo o
  que foi falado e ouvido e uma caixa para digitar comandos. O botão **?** mostra os
  comandos de voz.
- **Avisos**: chaves para ligar e desligar cada tipo de aviso e os tempos.
- **Voz e microfone**: voz, volume, velocidade, **Testar voz** (mostra por qual motor
  falou ou o motivo de não falar), microfone, modo *segurar tecla* ou *sempre ouvindo* e
  a tecla.
- **Minimapa**: calibração automática ou por clique, prévia do que a visão enxerga e
  sensibilidade.
- **Avançado**: tempos para fazer cada objetivo, ouro para voltar à base e a pasta do
  assistente.

**Sem som?** Abra *Voz e microfone* e clique em **Testar voz**. A mensagem embaixo diz
por qual motor ele falou (voz do Windows direto, PowerShell ou pyttsx3) ou por que não
conseguiu. Se ele diz que falou e você não ouviu, confira o volume e a saída de som do
Windows (fone ou caixa).

Toda mudança vale na hora e fica salva no `config.json`.

## De onde vêm as informações

| Fonte | O que dá |
|---|---|
| **Live Client Data API** (oficial da Riot, `127.0.0.1:2999`) | Placar: campeões, níveis, itens, CS, feitiços de invocador, quem está morto e por quanto tempo. Eventos: abates (com quem ajudou), dragões, vastilarvas, arauto, barão, torres, inibidores, ace. Seus status: vida e ouro. |
| **Visão da tela** (opcional) | Ícones dos inimigos no minimapa e barras de vida dos aliados perto da sua câmera. |
| **Sua voz** | Campos que você ou ele limparam, feitiços gastos, onde viu o jungler. |

O assistente **não vê o que o jogo esconde**: nada que está no fog, nada da memória do
jogo e nenhum arquivo injetado. Ele lê apenas o que já aparece na sua tela e no TAB,
para avisar quando você não está olhando.

## O que ele avisa

**Jungler inimigo**
- Toda vez que ele aparece ou muda de lugar no minimapa, na hora: lanes (*"Lee Sin na
  lane do top"*, *"no mid"*, *"na lane do bot"*), campos seus e dele (*"nos raptores
  dele"*, *"nos seus krugs. Está invadindo!"*), rio (*"no rio de baixo, perto do mid"*),
  caranguejos, pits e base. Se várias mudanças acontecem enquanto ele fala, só a posição
  mais nova é dita.
- Se o minimapa não estiver calibrado, ele calibra sozinho no começo da partida. Se não
  achar você no minimapa por 25 s, recalibra e avisa.
- Se ele fica alguns segundos num campo e sai, o campo é anotado como feito. Isso
  serve para os seus campos e para os dele.
- Vastilarvas pegas por ele, mesmo sem visão: o evento mostra que ele está no topo.
- Abates, dragões e torres com participação dele também revelam a posição.
- Lado em que ele começou a rota, nível 3 (três campos) e nível 4 (full clear), com
  aviso de onde e quando o gank é provável.
- *"Cuidado! Lee Sin perto de você"*, quando o ícone dele está perto do seu no minimapa.
- Lente do oráculo: *"suas caixas podem ser vistas"*.

**Laners**
- *"Mid inimigo desaparecido"*: o laner sumiu do minimapa por 7 s. Não avisa se ele
  voltou à base ou se o CS dele continua subindo, porque aí ele segue farmando.
- Quando o sumido reaparece fora da lane: *"Mid Zed apareceu no caranguejo de baixo"*.

**Aliados**
- *"Aliado perto com pouca vida, 20 por cento"*, lido das barras de vida na tela.
  Está em fase experimental.

**Decisão: gank, objetivo ou troca de lado**
- Para cada lane, objetivo e lado do mapa, calcula **quanto tempo você tem**:
  - jungler deles morto: tempo de renascer mais a caminhada até o local;
  - jungler visto: distância real no mapa até o alvo, menos o tempo desde que foi visto;
  - vantagem numérica (5 contra 3) e até quando ela dura;
  - feitiços inimigos gastos, informados por você;
  - outros inimigos vistos perto da lane ou do objetivo, e diferença de nível.
- *"Troque de lado: Lee Sin está invadindo você. Vivos no lado de baixo dele: raptores,
  krugs. Você tem cerca de 35 segundos."*
- *"Dragão nasce em 1 minuto e 40 e você tem 1300 de ouro: bom momento para voltar à
  base."*

## Comandos de voz

| Você fala | O que acontece |
|---|---|
| `fiz azul`, `raptores`, `limpei krugs` | Marca o seu campo como limpo agora |
| `azul inimigo`, `inimigo fez krugs` | Campo do inimigo; também anota o jungler deles ali |
| `roubei azul inimigo` | Campo do inimigo feito por você (não conta como visão dele) |
| `caranguejo de cima` / `de baixo` | Timer do caranguejo |
| `mid sem flash`, `suporte usou curar`, `Zed sem flash` | Timer do feitiço inimigo |
| `flash do mid voltou` | Cancela o timer |
| `jungler inimigo top` / `mid` / `bot` / `base` | Jungler visto ali |
| `jungler no meu azul`, `jungler no dragão` | Jungler visto perto daquele campo ou objetivo |
| `o que eu faço`, `status` | Melhor jogada agora, com a janela de tempo |
| `dragão`, `barão`, `arauto`, `larvas` | Tempo do objetivo e chance de fazer |
| `tempos` · `feitiços` · `onde está o jungler` | Resumos |
| `repete` · `silêncio` · `pode falar` | Controle da voz |

### Configurar por voz

| Você fala | O que acontece |
|---|---|
| `pausar` · `continuar` | Pausa ou retoma o assistente |
| `ligar modo competitivo` · `desligar modo competitivo` | Só avisos dentro das regras da Riot, ou modo livre (risco) |
| `desligar feitiços`, `ligar visão`, `desligar sumidos` | Liga/desliga um tipo de aviso (também: `campos`, `campos inimigos`, `objetivos`, `jungler`, `perigo`, `vida dos aliados`, `conselhos`) |
| `mais alto` · `mais baixo` | Volume |
| `mais rápido` · `mais devagar` | Velocidade da fala |
| `modo contínuo` · `modo tecla` | Sempre ouvindo ou segurar a tecla |
| `calibrar minimapa` | Calibra em 5 segundos (deixe o jogo na tela) |
| `configurações` | Fala o que está ligado e desligado |

## Ajustes

Quase tudo se ajusta na janela. Para o resto, crie ou edite `config.json` na pasta do
assistente só com o que quiser mudar. Todos os
valores possíveis estão em `config.padrao.json`. Exemplo:

```json
{
  "voice": { "push_to_talk_key": "f8" },
  "vision": { "mia_seconds": 6 },
  "features": { "enemy_spell_timers": false }
}
```

- `timers`: nascimento e renascimento de campos e objetivos. **Confira no patch atual.**
- `vision.ally_health.hsv_low` / `hsv_high`: cor da barra de vida dos aliados. Ajuste
  se usar modo daltônico.
- `vision.debug_dir`: uma pasta onde ele salva a cada 5 s o que leu do minimapa.
- `alerts`: com quanto tempo de antecedência avisar e a nota mínima para falar sozinho.

## Modo competitivo (ligado por padrão)

O modo competitivo segue as regras da Riot para apps de terceiros. Ele usa só a API
oficial da partida e o que você fala, e **não diz o que fazer**: dá informação.

| No modo competitivo | Fora dele (modo livre, por sua conta e risco) |
|---|---|
| Timers dos seus campos, caranguejos e objetivos | Também timers de campos inimigos |
| Eventos da partida: abates, dragões, vastilarvas, torres, lente do oráculo | Igual |
| Jungler inimigo visto (eventos e o que você fala), nível 3 e 4, lado em que começou | Também previsões de rota e janela de gank |
| "O que eu faço?" responde com números (5 contra 4, quem está morto e por quanto tempo), próximos objetivos e onde o jungler foi visto | Conselhos de jogada: gank, objetivo, troca de lado, voltar à base |
| Feitiços inimigos: **desligado** | Timers de feitiços inimigos |
| Leitura do minimapa: **desligada** | Jungler no minimapa, laner sumido, perigo, aliado com pouca vida |

- **Ligar ou desligar**: na página **Avisos** da janela (o cartão do topo) ou por voz:
  *"ligar modo competitivo"* / *"desligar modo competitivo"*.
- Para desligar pela janela, ele pede confirmação. Por voz, ele avisa do risco.
- No modo competitivo, as chaves dos recursos bloqueados ficam cinza. Suas escolhas
  são guardadas e voltam quando o modo é desligado.
- O menu lateral mostra **MODO COMPETITIVO** (verde) ou **MODO LIVRE · RISCO** (amarelo).

**O que se sabe das regras:** a Riot proíbe timers de ultimates inimigas, incluindo os
informados à mão, desde 13/03/2025. O guia de conformidade da Overwolf lista como
proibido acompanhar os feitiços inimigos. A regra geral é que nenhum app pode dar
vantagem injusta. A leitura do minimapa e os conselhos de jogada não têm regra escrita
clara, por isso também ficam fora do modo competitivo. O programa não injeta nada no
jogo, não lê a memória e não aperta teclas. Mesmo assim, as regras mudam: confira a
política atual da Riot antes de distribuir o assistente.

## Limitações (sinceras)

- A visão foi testada com imagens sintéticas, **não com o jogo real**. A calibração
  existe para isso: confira a imagem que ela gera. Ícones de skins muito diferentes ou
  a escala da interface podem exigir baixar o `match_threshold`.
- A barra de vida mostra *um* aliado com pouca vida perto da câmera, sem dizer qual. Ela
  depende da câmera estar em você.
- Os timers dos seus campos dependem de você dizer quando limpou. O jogo não informa,
  exceto quando a visão vê o jungler inimigo fazendo o campo.
- Os tempos de campos e objetivos mudam por patch. Confira em `config.padrao.json`.

## Para desenvolvedores

```
python -m jgassist.mock_server --speed 5          # partida falsa
python -m jgassist --url http://127.0.0.1:2999/liveclientdata/allgamedata --no-mic --no-vision
python -m jgassist --console --no-mic              # sem janela, comandos digitados
python -m unittest discover -s tests              # testes
```

Estrutura: `app.py` (laço e eventos), `advisor.py` (decisão), `awareness.py`
(minimapa → avisos), `mapdata.py` (geometria do mapa), `trackers.py` (timers e
posições), `vision/` (captura, detecção, calibração), `launcher.py` (atualização), `controller.py` (liga/desliga e configurações, usado pela
janela e pelos comandos de voz), `gui.py` (janela).
