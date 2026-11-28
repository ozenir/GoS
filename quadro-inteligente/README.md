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
- **Apoio pedagógico:** alerta de erro frequente, **papel de rascunho** (folha pautada flutuante que escreve deduções auxiliares), dúvidas prováveis e anotações privadas salvas automaticamente.
- **Problema irmão** ao final de cada aula, com atalho para preparar a aula dele; **material didático** (lista de exercícios + gabarito comentado) pronto para PDF.
- Cores pedagógicas consistentes e personalizáveis: dados (azul), intermediários (verde), variáveis (laranja), resultados (vermelho).
- Química: estruturas moleculares 2D e equações com `\ce{...}`.
- Biblioteca (renomear, excluir, custo) e exportação em PDF.
- **Aulas modelo por disciplina**, prontas para apresentar sem custo: Matemática (função quadrática), Física (pêndulo simples), Química (combustão do metano), Biologia (fotossíntese), Geografia (escala cartográfica), História (Revolução Industrial), Língua Portuguesa (crase) e Inglês (Present Perfect × Simple Past).
- Identidade visual do Instituto Elementar: azul-marinho e dourado, Bricolage Grotesque e Figtree.

## Requisitos

- Node.js **22.13+**.
- Uma chave da API da Anthropic (Claude) para as funções de IA.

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

Cada aula é um arquivo `server/aulas-salvas/<id>.json` (análise, aula, **anotações privadas do professor** e consumo da API); as fotos ficam em `server/aulas-salvas/imagens/` e o cache em `server/aulas-salvas/.cache/`. A pasta está no `.gitignore`: nada vai para o GitHub e cada computador tem suas próprias aulas. Aulas do banco SQLite da versão anterior são migradas automaticamente na primeira execução.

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
npm test            # esquema, avaliador de expressões, validação e pipeline pedagógico
```

O teste do pipeline usa um provedor simulado apenas para verificar orquestração, validação, correção automática e persistência; a aplicação em si sempre usa a IA real.

## Trocar o provedor de IA

Implemente a interface `AIProvider` (`server/src/ai/provider.ts`) e registre-a em `server/src/ai/index.ts`. O motor pedagógico, as rotas e o frontend não mudam.

## Segurança

- A chave da API fica somente no servidor.
- Uploads validados pelo conteúdo real (sharp), com limite de tamanho; imagens normalizadas antes de irem para a IA.
- A IA nunca envia código: gráficos usam um avaliador de expressões próprio (sem `eval`) e o KaTeX só confia na macro de marcação `\qimark`.
- Limite de requisições nas rotas de IA, cabeçalhos de segurança e processamento exclusivo por aula.
