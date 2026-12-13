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
- **Avisos**: o modo competitivo (com a exceção do jungler no minimapa) e as chaves para
  ligar e desligar cada tipo de aviso.
- **Extras**: lembrete de olhar o mapa, elo dos inimigos, dicas de build, ouro por
  minuto e primeiro item, e o painel por cima do jogo. Tudo isso vale no modo competitivo.
- **Voz e microfone**: voz, volume, velocidade, **Testar voz** (mostra por qual motor
  falou ou o motivo de não falar), microfone, modo *segurar tecla* ou *sempre ouvindo* e
  a tecla.
- **Minimapa**: calibração automática ou por clique, prévia do que a visão enxerga e
  sensibilidade.
- **Avançado**: tempos para fazer cada objetivo, ouro para voltar à base, tempos dos
  avisos e a pasta do assistente.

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

**Aliados** (experimental, **desligado por padrão**)
- *"Aliado perto com pouca vida, 20 por cento"*, lido das barras de vida na tela.
- Na versão 0.4 ele confundia a barra de mana (azul e fina, inclusive a sua) com vida
  baixa. Agora descarta barras finas, manchas que não são retângulos e coisas azuis com
  fundo escuro, e só avisa se a mesma barra aparecer baixa em duas leituras seguidas.
  Mesmo assim pode errar: ligue em *Avisos → Aliado com pouca vida* se quiser testar.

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

## Extras (valem no modo competitivo)

**Olhar o mapa.** Jogadores de alto elo olham o minimapa a cada 3 a 5 segundos, e
sempre depois de cada tropa, de cada campo e antes de entrar numa luta. O lembrete treina
esse hábito com um bip curto (ou a voz dizendo *"mapa"*) no intervalo que você escolher:
**treino** a cada 5 s, **normal** a cada 10 s ou **leve** a cada 20 s. No minuto antes de
dragão, vastilarvas, arauto e barão, ele fica duas vezes mais frequente. Começa aos 1:30
e para enquanto você está morto. Comece no normal e passe para o treino quando o bip
parar de incomodar: o objetivo é você olhar antes dele tocar.

**Elo dos inimigos.** No começo da partida ele busca o elo de todos pelo cliente do LoL
(a mesma informação que aparece no perfil de cada um) e fala: *"Maior elo inimigo: mid
Zed, Diamante 2, 60% de vitórias em 140 jogos. Média deles: Esmeralda 2; a nossa:
Platina 2. Jungler Lee Sin: Platina 1."* Avisa também quem tem taxa de vitórias muito
alta (62% ou mais em 20 jogos). Se o cliente não responder, dá para pôr uma chave da API
da Riot (developer.riotgames.com) em *Extras → Elo da partida*. Por voz: *"elo"*.

**Dicas de build.** Pela composição inimiga (classe e tipo de dano de cada campeão, e
listas de quem cura, dá escudo, suprime ou fica invisível), ele sugere: anticura,
resistência mágica ou armadura quando um tipo de dano domina, penetração contra tanques,
Presa da Serpente contra escudos, Faixa de Mercúrio contra supressão e Lente do Oráculo
contra invisíveis. Os nomes dos itens vêm do jogo em português, e itens que saíram do
patch são pulados. Você pode fixar o seu estilo (AD, AP ou tanque) ou deixar no
automático. Fala a dica principal no começo e mostra tudo no painel por cima do jogo.
Por voz: *"build"*.

**Ouro por minuto e primeiro item.** Aos 8 minutos e depois a cada 5 minutos: *"Ouro
por minuto: 395, bom. 600 de ouro em itens a mais que o Lee Sin."* Quando você fecha o
primeiro item lendário: *"Primeiro item, Cutelo Negro, fechado aos 9:42: bom."*

| Jungler | Excelente | Bom | Na média | Baixo |
|---|---|---|---|---|
| Ouro por minuto | 420 ou mais | 370 a 419 | 320 a 369 | menos de 320 |
| Primeiro item | até 9:00 | até 10:30 | até 12:00 | depois de 12:00 (atrasado) |

As outras rotas têm faixas próprias (suporte bem mais baixa, atirador mais alta). A API
do jogo não informa o ouro total, então ele estima: valor dos seus itens + ouro no bolso
- 500 iniciais. Poções e sentinelas de controle usadas não entram, então o número real é
um pouco maior. Por voz: *"ouro"* ou *"primeiro item"*. As faixas ficam em `economy` no
`config.json`.

**Painel por cima do jogo.** Um painel escuro e semitransparente, desenhado com as
imagens do próprio jogo (Data Dragon da Riot, baixadas uma vez e guardadas em
`cache/img`):

- **Build sugerida**: selo colorido com o motivo (anticura, tanques, dano mágico...),
  os rostos dos campeões inimigos que pedem aquilo, os **ícones dos itens** com o preço
  em ouro e o nome do item principal.
- **Elo dos inimigos**: rosto de cada campeão, função, **emblema do elo** na cor do elo,
  % de vitórias (verde alta, vermelha baixa) e número de jogos; o maior elo fica
  destacado. No topo, a média deles e a nossa.
- **Economia**: ouro por minuto em destaque, selo da nota e barra com as faixas
  (na média, bom, excelente); **ícone do primeiro item** com o tempo e a nota; diferença
  de ouro em itens para o seu oponente de rota.
- **Jungler inimigo**: rosto dele e onde foi visto.

O clique passa direto para o jogo. Em *Extras* você escolhe o lado (esquerda ou
direita), o tamanho (ele já se ajusta à resolução), a opacidade e quantas dicas de build
mostrar. **Precisa do LoL em modo "Sem bordas" ou "Janela"**: em tela cheia, o Windows
esconde qualquer janela por cima do jogo. Use *Mostrar prévia* para ver como fica fora
da partida.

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
| `elo` | Maior elo inimigo, % de vitórias e média dos times |
| `build` · `itens` | Dicas de build contra a composição inimiga |
| `ouro` · `primeiro item` | Ouro por minuto e tempo do primeiro item |
| `repete` · `silêncio` · `pode falar` | Controle da voz |

### Configurar por voz

| Você fala | O que acontece |
|---|---|
| `pausar` · `continuar` | Pausa ou retoma o assistente |
| `ligar modo competitivo` · `desligar modo competitivo` | Só avisos dentro das regras da Riot, ou modo livre (risco) |
| `desligar feitiços`, `ligar visão`, `desligar sumidos` | Liga/desliga um tipo de aviso (também: `campos`, `campos inimigos`, `objetivos`, `jungler`, `perigo`, `vida dos aliados`, `conselhos`, `lembrete de mapa`, `elo`, `build`, `ouro`, `overlay`) |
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
| Leitura do minimapa: **só para o jungler inimigo**, se a exceção estiver ligada (vem ligada); senão, desligada | Também laner sumido, perigo, aliado com pouca vida |
| Lembrete de olhar o mapa, elo, dicas de build, ouro por minuto, primeiro item e painel por cima do jogo | Igual |

- **Ligar ou desligar**: na página **Avisos** da janela (o cartão do topo) ou por voz:
  *"ligar modo competitivo"* / *"desligar modo competitivo"*.
- Para desligar pela janela, ele pede confirmação. Por voz, ele avisa do risco.
- No modo competitivo, as chaves dos recursos bloqueados ficam cinza. Suas escolhas
  são guardadas e voltam quando o modo é desligado.
- O menu lateral mostra **MODO COMPETITIVO** (verde) ou **MODO LIVRE · RISCO** (amarelo).
- **Exceção do jungler no minimapa** (cartão do topo da página Avisos): com ela ligada, o
  modo competitivo continua lendo o minimapa só para dizer onde o jungler inimigo
  apareceu. Laners sumidos, perigo e vida de aliado continuam desligados. Ler a tela
  não tem regra escrita clara da Riot: é zona cinzenta, use por sua conta e risco. Para
  ficar só no que é claramente permitido, desligue a exceção.
- Elo dos jogadores e dicas de build no painel são o que apps aprovados como Porofessor
  e Mobalytics mostram. O lembrete de mapa e a economia usam só o relógio do jogo e os
  seus próprios dados.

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
- O elo pelo cliente do LoL e o painel por cima do jogo foram testados com dados
  simulados, não com o cliente e o jogo reais. Se o elo não aparecer, veja o motivo em
  *Extras → Elo da partida*.
- O ouro por minuto é uma estimativa (a API não dá o ouro total).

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
