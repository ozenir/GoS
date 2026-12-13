# Novidades

## 0.6.0
- **Painel por cima do jogo redesenhado**, com as imagens reais do jogo (Data Dragon da Riot):
  - build sugerida com os ícones dos itens, preço em ouro e os rostos dos campeões que pedem aquela compra;
  - elo dos cinco inimigos com o rosto do campeão, emblema do elo na cor do elo, % de vitórias e jogos, maior elo destacado e médias dos times;
  - ouro por minuto em destaque com selo da nota e barra das faixas; ícone do primeiro item com tempo e nota;
  - jungler inimigo com o rosto e onde foi visto.
- Desenho liso em qualquer escala (cantos arredondados, textos e emblemas), tamanho automático pela resolução e ajuste de tamanho, opacidade, lado e número de dicas na página Extras.
- As imagens são baixadas uma vez e ficam em `cache/img`; enquanto não chegam, aparece um marcador com as iniciais.

## 0.5.0
- **Corrigido: falso aviso de aliado com pouca vida.** A barra de mana (azul e fina, inclusive a sua) era lida como vida baixa. Agora ele descarta barras finas, manchas irregulares e coisas azuis com fundo escuro, e só avisa se a mesma barra aparecer baixa em duas leituras seguidas. O aviso fica **desligado por padrão** (experimental).
- **Jungler no minimapa dentro do modo competitivo**: exceção opcional, ligada por padrão, que mantém a leitura do minimapa só para dizer onde o jungler inimigo aparece (lanes, campos seus e dele, rio). Laners sumidos, perigo e vida de aliado continuam desligados. Fica no cartão do topo da página Avisos e está marcada como zona cinzenta.
- **Lembrete de olhar o mapa**: bip curto ou a voz dizendo "mapa", a cada 5, 10 ou 20 s, mais frequente no minuto antes dos objetivos.
- **Elo da partida**: maior elo inimigo, % de vitórias, média dos dois times e elo do jungler deles, pelo cliente do LoL (ou pela API da Riot com uma chave sua). Por voz: "elo".
- **Dicas de build** pela composição inimiga (anticura, resistências, penetração, contra escudo, supressão e invisíveis), com nomes de itens do patch atual em português. Por voz: "build".
- **Ouro por minuto** aos 8 min e a cada 5 min, com nota e comparação com o seu oponente de rota, e **tempo do primeiro item** com nota (bom, na média, atrasado). Por voz: "ouro".
- **Painel por cima do jogo** (overlay): builds, elo, economia e jungler, semitransparente e sem pegar o clique. Precisa do jogo em modo Sem bordas.
- Página nova **Extras** na janela; os tempos dos avisos foram para **Avançado**.

## 0.4.0
- **Modo competitivo**, ligado por padrão: segue as regras da Riot para apps de terceiros.
  - Desliga os timers de feitiços inimigos, os timers de campos inimigos, a leitura do minimapa e os conselhos de jogada.
  - "O que eu faço?" responde só com informação: quantos estão vivos de cada lado, quem está morto e por quanto tempo, próximos objetivos e onde o jungler foi visto.
  - Tira as previsões e as frases que mandam fazer algo ("deixe uma caixa", "bom momento para voltar", "o lado de baixo está livre").
  - Ligar ou desligar pelo cartão do topo da página Avisos, ou por voz: "ligar/desligar modo competitivo". Para desligar pela janela, ele pede confirmação e avisa do risco de banimento.
  - Os recursos bloqueados ficam cinza na janela, e suas escolhas voltam quando o modo é desligado.
  - Selo no menu lateral: MODO COMPETITIVO ou MODO LIVRE · RISCO.
- Timers de campos inimigos agora têm uma chave própria ("desligar campos inimigos").
- "Visto agora" no lugar de "há 0 segundos".

## 0.3.2
- **Voz corrigida**: agora fala direto pela voz do Windows (SAPI), sem depender do pyttsx3, que às vezes ficava mudo. Se um jeito de falar falhar, ele tenta o próximo sozinho (SAPI pelo pywin32, SAPI pelo comtypes, PowerShell e pyttsx3).
- Encontra também as vozes instaladas em Configurações → Hora e idioma → Fala (como a Maria pt-BR).
- **Testar voz** fala mesmo com o assistente pausado ou em silêncio e mostra o resultado: por qual motor e voz falou ou o motivo do erro.
- **Janela nova**: tema escuro, menu lateral com o estado de cada parte, cartões compactos, chaves liga/desliga e janela menor (cabe em 780×500).
- A calibração automática só salva se achar campeões no recorte. Isso evita guardar um minimapa errado.

## 0.3.1
- **Jungler inimigo em todo lugar**: avisa na hora sempre que ele aparece ou muda de lugar no minimapa: lane do top, mid, lane do bot, qualquer campo (seu ou dele), rio (com "perto do mid/top/bot"), caranguejos, pits e base. Antes, andando visível, só rio, lanes e invasões eram ditos.
- Fala só a posição mais nova: se ele se mexe enquanto o aviso anterior ainda está na fila, o antigo é descartado.
- Sem falas repetidas quando o ícone treme na divisa entre duas áreas ou some e volta no mesmo lugar.
- **Calibração automática no começo da partida** quando o minimapa nunca foi calibrado.
- **Autoverificação da visão**: se o seu próprio ícone não aparece no minimapa por 25 s, recalibra sozinho e avisa.
- Avisa em voz quando a visão está indisponível ou quando o ícone do jungler inimigo não pôde ser baixado.

## 0.3.0
- **Janela do assistente** (interface gráfica): botão grande para ligar/pausar, status da partida e do jungler inimigo, registro de tudo o que foi falado e ouvido, e caixa para digitar comandos.
- Abas para escolher os **avisos** (cada um liga/desliga), a **voz** (qual voz, volume, velocidade, testar), o **microfone** (segurar tecla ou sempre ouvindo, trocar a tecla) e o **minimapa**.
- **Calibração dentro da janela**: automática (acha o minimapa sozinho) ou clicando nos cantos, prévia do que a visão enxerga e ajuste de sensibilidade.
- **Configurar por voz**: "pausar", "continuar", "desligar feitiços", "ligar visão", "desligar sumidos", "mais alto", "mais baixo", "mais rápido", "mais devagar", "modo contínuo", "modo tecla", "calibrar minimapa", "configurações".
- Tudo o que muda (na janela ou por voz) é salvo e vale na hora, sem reiniciar.
- O atalho abre a janela sem o terminal preto; a pergunta de atualização aparece numa janelinha.

## 0.2.0
- Mapa inteiro rastreado: a última posição de **cada** inimigo vem de abates, objetivos, torres, campos e do minimapa.
- **Visão do minimapa** (opcional): avisa onde o jungler inimigo apareceu (lane, rio, pit, campo), se está invadindo você, e anota sozinho os campos que ele fez.
- **Laner sumido**: "mid inimigo desaparecido" depois de 7 s fora do minimapa, e avisa onde ele apareceu se foi roamar.
- **Aliado perto com pouca vida** (experimental), lido das barras de vida na tela.
- **Perigo**: jungler inimigo perto de você no minimapa.
- **Vastilarvas** do inimigo avisadas uma a uma, mesmo sem visão, revelando o jungler no topo.
- **Trocar de lado**: sugere os campos do outro lado do mapa quando o jungler deles aparece longe ou invadindo.
- Início da rota do jungler inimigo e aviso de nível 3 e nível 4 (full clear).
- Torres derrubadas, lente do oráculo (cuidado com as caixas), sugestão de voltar à base antes do objetivo com ouro sobrando ou pouca vida.
- Instalador para Windows, atalho na Área de Trabalho e atualização automática que pergunta antes de instalar.

## 0.1.0
- Primeira versão: timers de campos e objetivos, feitiços inimigos por voz, janela de gank e objetivo.
