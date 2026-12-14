# Elementar · Quadro de Aulas

Envie a foto de uma questão (Matemática, Física ou qualquer disciplina). A IA lê, resolve, **verifica** e transforma a resolução em uma **aula em etapas**: à esquerda, o quadro é escrito à mão na tela; à direita, o roteiro do que o professor deve falar, sincronizado trecho a trecho.

| Tela completa (16:9) | Reels (9:16) |
|---|---|
| ![Tela completa](docs/img/tela-completa.jpg) | ![Reels](docs/img/reels.jpg) |

- **Especificação revisada do projeto:** [docs/ESPECIFICACAO.md](docs/ESPECIFICACAO.md)
- **Arquitetura e organização dos componentes:** [docs/ARQUITETURA.md](docs/ARQUITETURA.md)

## Principais recursos

- Upload por arrastar/soltar, seleção, colagem (Ctrl+V) ou câmera do celular; rotação e correção de orientação.
- **Fase A — análise e resolução:** transcrição, conceitos, fórmulas com origem e hipóteses, resolução passo a passo, verificação de cálculos e unidades, nível de confiança e **incertezas** que o professor confirma antes de gerar a aula (a IA não inventa dados).
- **Fase B — aula:** blocos pedagógicos dinâmicos, quadro + roteiro com sincronização por segmento de fala.
- **Quadro manuscrito animado:** equações surgindo símbolo a símbolo (KaTeX), traços, vetores, figuras, gráficos e tabelas desenhados à mão; círculos e anotações sobre partes de equações; marca-texto em resultados; conectores entre elementos.
- **Formatos:** tela completa ou **Reels 9:16 (1080×1920)** com áreas seguras, guias do Instagram, cabeçalho da etapa e assinatura.
- Navegação por etapa ou **por fala**, repetir, pausar, revelar tudo, velocidade, tela cheia, atalhos de teclado e passadores de slides.
- Temas papel / quadro branco / lousa; fórmulas manuscritas ou tipográficas.
- **Recursos da IA** sob demanda: explicar de outra forma, origem da fórmula, analogia, outra solução, exemplo adicional, exercícios semelhantes.
- **Modo manual:** nada é escrito até o clique em “Próxima fala”.
- **Apoio pedagógico:** alerta de erro frequente, **papel de rascunho**, dúvidas prováveis e anotações privadas salvas automaticamente.
- **Papel de rascunho que convence:** cada rascunho é uma demonstração completa — o que se quer mostrar, um caso concreto que torna a ideia plausível, a dedução linha a linha (cada passo justificado à margem) e a conferência com números. O botão do rascunho aparece no roteiro, logo abaixo da fala que escreve a passagem que ele justifica. Ao abri-lo, o painel vira o **roteiro do rascunho**: a fala do professor, sincronizada com a escrita da folha (→ avança, Espaço pausa, Esc volta), e as dúvidas prováveis do aluno sobre aquela demonstração. Se a dedução usa outra definição ou fórmula ainda não demonstrada, abre-se um **sub-rascunho** por cima da folha.
- **Simulador da aula** (Física, Matemática, Química e Biologia): o botão **Simular**, sempre disponível na apresentação, abre o simulador daquela aula por cima do quadro, com os dados do exercício. O quadro pausa e o painel lateral vira o **roteiro da simulação**: experimentos guiados (um clique monta e roda), a pergunta para a turma, a resposta (revelada pelo professor) e as dúvidas prováveis. Cada grandeza tem sempre a mesma cor na cena, nos controles e nos resultados, e os rótulos nunca se sobrepõem. Atalhos: Espaço pausa, Enter roda, R recomeça, Esc volta à aula. Ao preparar uma aula nova, a IA escolhe o simulador no catálogo (ou nenhum, quando não faz sentido) e escreve os experimentos.
- **Problema irmão** ao final de cada aula, com atalho para preparar a aula dele; **material didático** (lista de exercícios + gabarito comentado) pronto para PDF.
- Cores pedagógicas consistentes e personalizáveis: dados (azul), intermediários (verde), variáveis (laranja), resultados (vermelho).
- Química: estruturas moleculares 2D e equações com `\ce{...}`.
- **Biblioteca em pastas, por fundamento:** Física › Mecânica › fundamento (Gravitação, Leis de Newton, Hidrostática...). Ao abrir um fundamento aparecem a **Aula** e a **Aula de exercícios**; um fundamento sem aula aparece como "em preparação", com atalho para prepará-lo com a IA. As demais disciplinas mostram a lista de aulas direto (não há pastas por série). O fundamento e o tipo são escolhidos ao criar a aula; cada aula pode ser movida de pasta, renomeada ou excluída, e há busca em todas as pastas. Exportação em PDF.
- **Aulas modelo por disciplina**, prontas para apresentar sem custo: Matemática (função quadrática), Física (pêndulo simples), Química (combustão do metano), Biologia (fotossíntese), Geografia (escala cartográfica), História (Revolução Industrial), Língua Portuguesa (crase) e Inglês (Present Perfect × Simple Past).
- **Aula de pré-requisitos (experimento, no pêndulo simples):** o botão **Pré-requisitos**, ao lado de **Simular**, abre uma aula que prepara a aula do pêndulo; nela, o botão **Ir para a aula** volta. Veja a seção abaixo.
- **Física · Mecânica por fundamento** — os 19 fundamentos com aula e aula de exercícios prontas, com demonstrações, exemplos resolvidos, rascunhos e sub-rascunhos. Veja a tabela abaixo.

## Aula de pré-requisitos (experimento: pêndulo simples)

Quando o aluno entende a aula mas não consegue fazer sozinho, quase sempre falta um "tijolo" anterior, ou o "entendi" era só reconhecimento (ilusão de fluência). A aula **Pré-requisitos do pêndulo simples** (`server/src/samples/pendulum-prerequisites.ts`) ataca os dois problemas antes da aula do pêndulo. Os seis tijolos são o que a dedução de $T_0 = 2\pi\sqrt{\ell/g}$ usa sem ensinar: (1) seno e cosseno, (2) decompor forças, (3) 2ª lei numa direção, com sinal, (4) radiano, (5) taxa de variação e (6) período, frequência e $\omega$.

A aula é pensada para **alunos com dificuldade de aprendizagem**, em aula particular, e segue o método de [docs/METODO-DE-AULA.md](docs/METODO-DE-AULA.md) — adotado para todas as aulas novas. São 23 etapas em 4 encontros de uns 45 minutos:

| Etapas | Encontro | O que acontece |
|---|---|---|
| 1–5 | 1 · onde estamos | mapa dos tijolos, aquecimento sem consulta, diagnóstico (uma pergunta por tijolo), gabarito passo a passo com análise de erro e rastreio (nas orientações), desafio antes da teoria |
| 6–12 | 2 · lado das forças | revisão relâmpago; tijolos 1, 2 e 3 |
| 13–19 | 3 · lado do movimento | revisão relâmpago; tijolos 4, 5 e 6 |
| 20–23 | 4 · juntar tudo | revisão relâmpago (com um tijolo antigo), exercícios misturados, explicar e conectar, ticket de saída |

Cada tijolo tem duas etapas. **Entender:** pergunta de "por quê" → experiência concreta (régua, barbante, estojo, pote, chaveiro) → desenho e vocabulário → regra derivada (com rascunho e sub-rascunho) → pergunta relâmpago → exemplo resolvido pensando em voz alta. **Praticar:** cartão do procedimento → apoio que diminui (resolvido → juntos → com o cartão → sem o cartão) com escada de dicas → correção imediata → "cuidado" com o erro comum → o aluno explica com as próprias palavras. Os textos-padrão das orientações ficam em `server/src/samples/metodo.ts`, e o teste `assertMetodo` (`server/test/metodo.ts`) confere a estrutura.

**Quadro × roteiro.** No quadro fica só o que se mostra ao aluno: exemplos, resoluções passo a passo e explicações com ilustrações. Tudo o que é para o professor está no roteiro, ao lado, em ordem cronológica: cada fala pode trazer uma **orientação pedagógica** (campo opcional `cue` do segmento do roteiro, terceiro item do `Say` em `kit.ts`), que aparece grifada em âmbar logo antes da fala a que se refere — e também no PDF da aula. As falas ao aluno continuam no texto normal.

A ligação entre as duas aulas fica nos campos `prerequisiteLesson` / `prerequisiteFor` da aula (definidos em `server/src/samples/seed.ts`). Para repetir o experimento em outra aula, escreva a aula de pré-requisitos no mesmo formato e registre-a em `BASE` com `prerequisiteFor: "<id da aula>"`.

## Matemática · Círculo: área, arco e setor (aula de exercícios)

Aula de exercícios em 4 encontros (`server/src/samples/matematica-circulo.ts`), no método de
`docs/METODO-DE-AULA.md`, com a variante "aula de exercícios". A ideia que une tudo é a **fração da
volta** ($\alpha/360^\circ$): o arco é essa fração do contorno $2\pi R$, e o setor, essa fração da área
$\pi R^2$.

| Encontro | Etapas | Conteúdo |
|---|---|---|
| 1 | 1–6 | partes do círculo, aquecimento; contorno e área (pizza rearrumada); exercícios resolvidos 1–3 |
| 2 | 7–14 | revisão; comprimento do arco (4–6) e área do setor (7–8) |
| 3 | 15–19 | revisão; regiões compostas: coroa (9) e segmento circular (10); mistura |
| 4 | 20–26 | revisão; 5 desafios (resolução só nas orientações do roteiro); ticket de saída |

São 10 exercícios resolvidos, cada um com um item gêmeo para o aluno, e 5 desafios em que o quadro
mostra só o enunciado e a figura. O simulador **Arco e setor circular** deixa mudar o raio e o ângulo.

## Física · Mecânica, por fundamento

A Física é organizada por **fundamento**, não por série (a BNCC organiza o Ensino Médio por área e habilidades, sem fixar a série de cada conteúdo). A lista de fundamentos e a ordem ficam em `shared/src/catalog.ts` (`CURRICULUM`); cada fundamento tem uma **aula** (`fisica-<fundamento>`) e uma **aula de exercícios** (`fisica-<fundamento>-questoes`). Quando mais de uma aula pronta cobre o mesmo fundamento, elas são juntadas numa aula só (e as listas de questões, numa lista só, em blocos, com as questões renumeradas) por `server/src/samples/fisica/merge.ts`.

| # | Fundamento | Aulas prontas que o compõem (tabela seguinte) |
|---|---|---|
| 1 | Introdução à Cinemática | aula própria (tabela de aulas novas) |
| 2 | Movimento Retilíneo Uniforme | 2 |
| 3 | Movimento Retilíneo Uniformemente Variado | 3 |
| 4 | Análise Gráfica | aula própria |
| 5 | Cinemática Vetorial | 5 |
| 6 | Lançamentos | 4 + 6 |
| 7 | Movimento Circular | 7 |
| 8 | Leis de Newton | 8 + 10 + 14 |
| 9 | Atrito e Resistência do Ar | 9 |
| 10 | Dinâmica do Movimento Circular | 11 |
| 11 | Trabalho e Energia | 12 + 13 |
| 12 | Impulso e Quantidade de Movimento | 15 |
| 13 | Colisões | aula própria |
| 14 | Equilíbrio de Corpo Extenso | 17 + 18 |
| 15 | Leis de Kepler | aula própria |
| 16 | Gravitação | 16 |
| 17 | Hidrostática | 19 + 20 |
| 18 | Hidrodinâmica | aula própria |
| 19 | Análise Dimensional | 1 |

O mapeamento está em `server/src/samples/fisica/index.ts`.

Aulas escritas já por fundamento (arquivos `introducao-cinematica.ts`, `analise-grafica.ts`, `colisoes.ts`, `leis-de-kepler.ts` e `hidrodinamica.ts`):

| Fundamento | Conteúdo | Simulador |
|---|---|---|
| Introdução à Cinemática | ponto material, referencial (repouso, movimento e trajetória relativos), deslocamento × distância, velocidade média escalar e vetorial, km/h ÷ 3,6 | movimento retilíneo |
| Análise Gráfica | eixos, inclinação e área nos gráficos $s \times t$, $v \times t$ e $a \times t$; tangente e velocidade instantânea; área com sinal | movimento retilíneo |
| Colisões | conservação de $Q$, coeficiente de restituição, choques elástico, parcial e inelástico, energia dissipada | colisões |
| Leis de Kepler | panorama histórico, as três leis com o enunciado em destaque, elipse e excentricidade, velocidade areolar, periélio × afélio, $T^2/a^3$ e $a = (d_P + d_A)/2$ — sequência baseada no material de aula do professor | órbitas |
| Hidrodinâmica | vazão, continuidade, Bernoulli (energia por volume), Venturi, Torricelli | escoamento em tubo (novo) |

As aulas prontas que compõem os demais fundamentos (arquivos em `server/src/samples/fisica/`):

| # | Aula | Habilidades BNCC | Demonstrações em rascunho |
|---|---|---|---|
| 1 | Grandezas, unidades e notação científica | EM13CNT301 | fator de conversão; potências de 10 (e expoente zero/negativo); critério $\sqrt{10}$ da ordem de grandeza |
| 2 | Movimento uniforme e encontro de móveis | EM13CNT204, EM13CNT301 | função horária para todo $t$; inclinação = velocidade; área sob $v \times t$ = deslocamento |
| 3 | MUV: aceleração, funções horárias e Torricelli | EM13CNT204 | área sob $v \times t$ com velocidade variável (fatias); área do trapézio; fatoração de Torricelli; $(a-b)(a+b)$ |
| 4 | Queda livre e lançamento vertical | EM13CNT204 | independência da massa (Galileu); $v = 0$ mas $a = -g$ no topo; simetria subida–descida; completar quadrado |
| 5 | Vetores: soma, decomposição e travessia de um rio | EM13CNT204, EM13CNT301 | componente $A\cos\theta$ pelo triângulo retângulo; a correnteza não muda o tempo de travessia |
| 6 | Lançamento oblíquo | EM13CNT204 | decomposição de vetores; $\sin 30^\circ$ e $\cos 30^\circ$; independência dos movimentos; $\sin 2\theta = 2\sin\theta\cos\theta$ |
| 7 | Movimento circular uniforme | EM13CNT204 | $v = \omega R$; radiano; $a_c = v^2/R$ por triângulos semelhantes |
| 8 | Leis de Newton | EM13CNT204, EM13CNT101 | inércia (rampas de Galileu); $F = ma$ a partir de dados; forças internas se cancelam |
| 9 | Plano inclinado com atrito | EM13CNT204 | $f_{at} = \mu N$ (dados); ângulo da decomposição; soma dos ângulos do triângulo |
| 10 | Polias e blocos ligados por fios | EM13CNT204, EM13CNT101 | tração igual nos dois lados da polia ideal; a corda puxada dobra na polia móvel |
| 11 | Força centrípeta: curvas, lombadas e looping | EM13CNT204 | atrito estático na curva; velocidade mínima no topo do looping |
| 12 | Trabalho, energia cinética e potência | EM13CNT101, EM13CNT106 | fator $\cos\theta$; Torricelli pelo gráfico; $P = Fv$ |
| 13 | Energia potencial e conservação da energia mecânica | EM13CNT101 | trabalho do peso independe do caminho; $\cos(90^\circ - \theta) = \sin\theta$; a normal não trabalha |
| 14 | Força elástica e energia potencial elástica | EM13CNT101, EM13CNT204 | trabalho = área do gráfico $F \times x$; molas em série $1/k = 1/k_1 + 1/k_2$ |
| 15 | Impulso, quantidade de movimento e colisões | EM13CNT101 | impulso com força variável; atrito desprezível no choque |
| 16 | Gravitação universal e leis de Kepler | EM13CNT204 | teste da Lua ($g/60^2$); distância ao centro; dedução de $T^2 \propto r^3$; raiz cúbica em notação científica |
| 17 | Equilíbrio do ponto material: trações em fios | EM13CNT204, EM13CNT301 | decomposição em eixos; triângulo de forças; fios quase horizontais |
| 18 | Momento de uma força, alavancas e corpo extenso | EM13CNT204, EM13CNT301 | $M = F d$ com braço perpendicular; o polo pode ser qualquer ponto |
| 19 | Hidrostática: pressão, Stevin e Pascal | EM13CNT101, EM13CNT301 | peso da coluna $\rho A h g$; a prensa multiplica força, não energia |
| 20 | Empuxo e princípio de Arquimedes | EM13CNT101, EM13CNT301 | empuxo pela diferença de pressões; vale para qualquer forma |

Na biblioteca, cada aula tem uma capa desenhada com o símbolo do tema (régua, bolinhas igualmente espaçadas do MU, parábola do lançamento, polia, mola, gangorra, tanque com pressão...), e as listas de questões têm um caderno com lápis. Os desenhos ficam em `web/src/components/LessonIcon.tsx`; o ícone de cada aula modelo é definido em `server/src/samples/seed.ts` e `fisica/index.ts`.

### Questões resolvidas (ENEM e ITA)

A aula de exercícios de cada fundamento é a aula **"Questões resolvidas"**: blocos de 6 questões de provas aplicadas (um bloco por aula pronta do fundamento) — 1 de aquecimento, 3 no nível do ENEM e 2 no nível do ITA —, cada uma em duas etapas (enunciado com leitura guiada; resolução com gabarito e um **macete** em destaque), com dúvidas prováveis, rascunhos nas passagens mais difíceis e um simulador com experimentos ligados às questões. A fonte de cada questão (prova, ano e número) aparece no quadro e nas notas do professor; quando o original depende de figura ou tem alternativas em forma de gráfico, a questão é marcada como "adaptada" e o gabarito oficial é indicado. Nas listas de Leis de Kepler e Colisões, temas que o ENEM quase não cobra (as colisões do ENEM já estão na lista de Impulso), questões mais acessíveis do ITA ocupam o nível intermediário, com a fonte real indicada; nas questões dissertativas do ITA, que não têm gabarito oficial, a resolução é marcada como nossa. Os arquivos ficam em `server/src/samples/fisica/questoes/`.

| # | Aula | Aquecimento | Nível ENEM | Nível ITA |
|---|---|---|---|---|
| 1 | Grandezas e unidades | ENEM 2026 (radar) | ENEM 2018, 2026, 2021 | ITA 2026, ITA 2027 |
| 2 | Movimento uniforme | ENEM 2023 (eco) | ENEM 2023, 2025, 2019 | ITA 2025, ITA 2020 |
| 3 | MUV | ENEM 2012 (metrô) | ENEM 2020, 2017, 2016 | ITA 2023, ITA 2020 |
| 4 | Queda livre | ENEM 2021 (resistência do ar) | ENEM 2023, 2011, 2013 | ITA 2024 (2 questões) |
| 5 | Vetores | ENEM 2016 2ª aplic. (motos nas rampas) | ENEM 2021 PPL, 2014*, 2025* | ITA 2013, ITA 2011 |
| 6 | Lançamentos | ENEM 2020 (bolinha na mesa) | ENEM 2025, 2024, 2022 | ITA 2026, ITA 2027 |
| 7 | Movimento circular | ENEM 2019 (foguete) | ENEM 2016, 2018, 2009 | ITA 2027, ITA 2024 |
| 8 | Leis de Newton | ENEM 2014 (Galileu) | ENEM 2019, 2023, 2016 | ITA 2027, ITA 2018 |
| 9 | Atrito e plano inclinado | ENEM 2013 (atrito nos pés) | ENEM 2023, 2025, 2012 | ITA 2017 (2 questões) |
| 10 | Polias e blocos ligados | ENEM 2023* (academia) | ENEM 2016*, 2016*, 2021 PPL | ITA 2011, ITA 2012 |
| 11 | Força centrípeta | ENEM 2016 2ª aplic. (asteroide) | ENEM 2020 digital, 2022*, 2009* | ITA 2016, ITA 2012 |
| 12 | Trabalho e potência | ENEM 2015 (Usain Bolt) | ENEM 2015, 2016, 2026 | ITA 2021, ITA 2026 |
| 13 | Conservação da energia | ENEM 2012 (carrinho de corda) | ENEM 2018, 2022, 2015 | ITA 2022, ITA 2025 |
| 14 | Força elástica | ENEM 2012* (carrinho de corda) | ENEM 2024 PPL, 2019 PPL, 2015* | ITA 2012, ITA 2017 |
| 15 | Impulso e colisões | ENEM 2024 (zona de deformação) | ENEM 2022, 2019, 2026 | ITA 2022, ITA 2018 |
| 16 | Gravitação | ENEM 2022 (buraco negro) | ENEM 2009, 2014, 2013 | ITA 2025, ITA 2024 |
| 17 | Equilíbrio do ponto material | ENEM 2024 PPL (o que é força) | ENEM 2019*, 2022, 2023* | ITA 2016, ITA 2010 |
| 18 | Momento e alavancas | ENEM 2018 (pinça) | ENEM 2015, 2024, 2021 PPL* | ITA 2013, ITA 2018 |
| 19 | Hidrostática | ENEM 2010 (seringa) | ENEM 2025, 2013, 2015 | ITA 2026, ITA 2015 |
| 20 | Empuxo | ENEM 2010 (escultura na piscina) | ENEM 2011, 2012, 2017 2ª aplic. | ITA 2025, ITA 2016 |
| — | Introdução à Cinemática | ENEM 2013 (ola mexicana) | ENEM 2012, 2023 PPL, ITA 2009 | ITA 2009, ITA 2018 |
| — | Análise Gráfica | ENEM 2018 PPL (carro de teste) | ENEM 2017, 2022, ITA 2017 | ITA 2018, ITA 2023 |
| — | Colisões | ITA 2015 (nêutrons) | ITA 2012, 2010, 2009 | ITA 2013, ITA 2017 |
| — | Leis de Kepler | ENEM 2012 (laço de Marte) | ITA 2010, ITA 2008, ENEM 2024 PPL | ITA 2011, ITA 2013 |
| — | Hidrodinâmica | ENEM 2026 (polegar na mangueira) | ENEM 2014, 2013, 2020 PPL | ITA 2022, ITA 2016 |

\* questão que também aparece na lista de outra aula, com outro foco (a abertura da lista avisa). Para os temas novos (vetores, polias, estática, hidrostática), o ENEM regular tem poucas questões; por isso entram também a reaplicação (PPL), a 2ª aplicação, a edição digital e provas mais antigas do ITA (2010 a 2016).

### Simuladores

| Simulador | Aulas modelo |
|---|---|
| Régua de velocidades e ordens de grandeza | Grandezas e unidades |
| Movimento retilíneo (MU, MUV, encontro, gráficos s × t e v × t) | Introdução à Cinemática, Movimento uniforme, MUV, Análise Gráfica |
| Soma e decomposição de vetores (resultante, componentes, diferença) | Vetores |
| Lançamento oblíquo, horizontal e vertical (vários planetas, alvo) | Queda livre, lançamentos |
| Movimento circular uniforme | Movimento circular |
| Leis de Newton: blocos encostados (ação e reação) | Leis de Newton |
| Plano inclinado com atrito | Atrito e plano inclinado |
| Talha com polias móveis (força, corda puxada, vários planetas) | Polias e blocos ligados |
| Carro na curva (atrito necessário × disponível, derrapagem) | Força centrípeta |
| Trabalho, energia cinética e potência | Trabalho e potência |
| Conservação da energia (rampa de skate) | Conservação da energia |
| Lançador de mola (lei de Hooke, energia elástica, velocidade de saída) | Força elástica |
| Colisões e quantidade de movimento | Impulso, Colisões |
| Órbitas e leis de Kepler | Gravitação, Leis de Kepler |
| Escoamento num tubo de Venturi (continuidade, Bernoulli, manômetros) | Hidrodinâmica |
| Nó com dois fios (trações e triângulo de forças) | Equilíbrio do ponto material |
| Gangorra (momentos, equilíbrio e giro) | Momento e alavancas |
| Pressão na profundidade e prensa hidráulica | Hidrostática |
| Bloco no líquido (peso, empuxo, fração submersa, peso aparente) | Empuxo |
| Pêndulo simples (integração numérica) | Pêndulo simples |
| Função quadrática | Matemática (função do 2º grau) |
| Arco e setor circular (fração da volta, arco, área do setor) | Matemática (círculo, arco e setor) |
| Reações químicas com moléculas (balanceamento, limitante) | Química |
| Fotossíntese e fatores limitantes | Biologia |

Cada lista de questões usa o simulador da sua aula, com experimentos montados a partir das questões.

O catálogo fica em `shared/src/simulators.ts` (parâmetros, limites e cores) e os desenhos em `web/src/sim/modules/`. Os simuladores das aulas modelo estão em `server/src/samples/simulators.ts`.

Para acrescentar um fundamento (ou uma aula a um fundamento "em preparação"), escreva a aula e a lista no mesmo formato (atalhos em `server/src/samples/kit.ts` e `fisica/questoes/kit.ts`) e registre-as em `FUNDAMENTOS`, em `server/src/samples/fisica/index.ts`. Para organizar outra disciplina por fundamento, acrescente as áreas e os fundamentos dela em `CURRICULUM` (`shared/src/catalog.ts`).
- Identidade visual do Instituto Elementar: azul-marinho e dourado, Bricolage Grotesque e Figtree.

## Requisitos

- Node.js **22.13+**.
- Uma chave da API da Anthropic (Claude) para as funções de IA.

## Instalar no Mac com ícone (sempre na versão mais recente)

Abra o **Terminal** (⌘ + Espaço, digite “Terminal”) e cole:

```bash
curl -fsSL https://raw.githubusercontent.com/ozenir/GoS/claude/admiring-franklin-3al4ux/quadro-inteligente/scripts/mac/instalar.sh | bash
```

O instalador instala o Node.js se faltar (pede a senha do Mac), baixa o sistema para `~/QuadroInteligente` e cria o aplicativo **Quadro Inteligente** (com ícone) em `~/Applications`, com um atalho na Mesa. Para tê-lo na Dock, arraste-o para lá.

Como o ícone funciona:

- O sistema roda **em segundo plano**, no endereço http://127.0.0.1:8787, sem depender de nenhuma janela do Terminal.
- **A cada clique, o ícone procura uma versão nova no GitHub.** Se houver, aparece uma janela com a lista do que mudou e a pergunta se deve baixar agora:
  - **Atualizar**: abre-se uma janela do Terminal que baixa a atualização, instala o que for preciso, reinicia o sistema e abre o navegador. Essa janela pode ser fechada no fim.
  - **Agora não**: o sistema abre como está. A pergunta volta no próximo clique.
- Sem versão nova (ou sem internet), o clique só abre o navegador; se o sistema não estiver rodando, o Terminal o inicia antes.
- A lógica do ícone fica em `scripts/mac/abrir.sh`, que chega com as atualizações. Instalações antigas (que atualizavam sem perguntar) trocam o lançador do ícone sozinhas na primeira vez que usam a versão nova.
- Aulas salvas e a chave da API (`server/.env`) são preservadas nas atualizações. Na primeira vez, o Terminal pede a chave (dá para pular e colocar depois em `server/.env`).
- Para encerrar o sistema: `bash ~/QuadroInteligente/scripts/mac/iniciar.command --parar` (ele também para ao desligar o Mac). Registro do servidor: `~/QuadroInteligente/quadro.log`.

## Iniciar com clique duplo

- **Windows:** `Quadro Inteligente.cmd`
- **Mac:** `Quadro Inteligente.command`

Os atalhos ficam na pasta `quadro-inteligente`. Eles verificam o Node.js, instalam as dependências quando necessário, criam o `server/.env` na primeira vez e abrem o navegador quando o sistema estiver pronto. Para ter o atalho na área de trabalho: no Windows, clique com o botão direito → *Enviar para* → *Área de trabalho (criar atalho)*; no Mac, arraste o arquivo para a Dock ou crie um alias.

## Como executar (manual)

```bash
cd quadro-inteligente
npm install
cp .env.example server/.env      # e preencha ANTHROPIC_API_KEY
npm run dev                      # API em :8787 e interface em http://localhost:5173
```

Produção (um único processo servindo API e interface):

```bash
npm run build
npm start                        # http://127.0.0.1:8787
```

Variáveis em `server/.env` (veja `.env.example`): `ANTHROPIC_API_KEY`, `AI_QUALITY`, `AI_MODEL_STRONG`, `AI_MODEL_FAST`, `AI_EFFORT_*`, `AI_CACHE`, `PORT`, `HOST`, `DATA_DIR`.

## Custo e modelos

| Perfil | Resolve (Fase A) | Monta a aula (Fase B) | Estimativa por aula |
|---|---|---|---|
| Mínimo | Claude Haiku 5.5 | Claude Haiku 5.5 | ≈ US$ 0,02 |
| **Equilibrado (padrão)** | Claude Sonnet 5.5 | Claude Haiku 5.5 | ≈ US$ 0,12 |
| Máxima qualidade | Claude Sonnet 5.5 | Claude Sonnet 5.5 | ≈ US$ 0,50 |

O perfil é escolhido em cada aula. O custo estimado de cada aula aparece na revisão e na biblioteca. Economias automáticas: cache local de respostas, imagem limitada a 1568 px, foto reenviada à Fase B só quando há figura, cache de prompt e esforço de raciocínio médio/baixo.

## Armazenamento local

Cada aula é um arquivo `server/aulas-salvas/<id>.json` (análise, aula, disciplina, fundamento e tipo — que definem a pasta na biblioteca —, **anotações privadas do professor** e consumo da API); as fotos ficam em `server/aulas-salvas/imagens/` e o cache em `server/aulas-salvas/.cache/`. A pasta está no `.gitignore`: nada vai para o GitHub e cada computador tem suas próprias aulas. Aulas do banco SQLite da versão anterior são migradas automaticamente na primeira execução.

## Atalhos na apresentação

| Tecla | Ação |
|---|---|
| → / PageDown / Enter | Próxima etapa (ou próxima fala no modo Manual) |
| ← / PageUp | Etapa anterior |
| Espaço | Pausar / continuar |
| R | Repetir a etapa |
| A | Revelar tudo |
| F | Tela cheia |
| S | Mostrar/ocultar roteiro |

## Testes e verificação

```bash
npm run typecheck   # shared, server e web
npm test            # esquema, avaliador de expressões, validação, pipeline pedagógico e aulas modelo
```

Verificação visual das aulas (com o sistema rodando; precisa do Playwright com o Chromium):

```bash
node scripts/verificar-quadros.mjs                 # todas as aulas, em dois temas
node scripts/verificar-quadros.mjs <id-da-aula>    # só uma aula
```

Abre cada etapa como na apresentação e aponta etapas que precisam de rolagem, letras de fórmula
cortadas, linhas de derivação encostadas, rótulos de figura sobrepostos ou fora da figura e rótulos de
ângulo fora da abertura do ângulo.

O teste do pipeline usa um provedor simulado apenas para verificar orquestração, validação, correção automática e persistência; a aplicação em si sempre usa a IA real.

## Trocar o provedor de IA

Implemente a interface `AIProvider` (`server/src/ai/provider.ts`) e registre-a em `server/src/ai/index.ts`. O motor pedagógico, as rotas e o frontend não mudam.

## Segurança

- A chave da API fica somente no servidor.
- Uploads validados pelo conteúdo real (sharp), com limite de tamanho; imagens normalizadas antes de irem para a IA.
- A IA nunca envia código: gráficos usam um avaliador de expressões próprio (sem `eval`) e o KaTeX só confia na macro de marcação `\qimark`.
- Limite de requisições nas rotas de IA, cabeçalhos de segurança e processamento exclusivo por aula.
