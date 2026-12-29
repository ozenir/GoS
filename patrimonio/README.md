# Patrimônio

App de gestão patrimonial pessoal para iOS e Android, em português. Reúne contas, cartões, orçamento,
metas, investimentos, bens e dívidas para mostrar o patrimônio de verdade, não só o saldo do banco.

Feito com Expo SDK 58, React Native, TypeScript e Expo Router. Os dados ficam no aparelho.

## Rodar

```bash
npm install
npx expo start
```

Leia o QR code com o Expo Go (Android) ou com a câmera (iPhone). O Face ID não funciona no Expo Go:
para testar o bloqueio no iPhone, gere uma versão de desenvolvimento (`npx expo run:ios`, em um Mac, ou EAS Build).

## Verificar

```bash
npm test
npm run typecheck
```

## Publicar

O EAS Build compila na nuvem, sem Mac nem Android Studio. Exige conta na Expo, na Apple (App Store) e no Google (Play Store).

```bash
npx eas-cli@latest build --platform all
```

Antes do primeiro envio, troque `com.patrimonio.app` em `app.json` por um identificador seu.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/core/domain` | Regras financeiras em TypeScript puro, sem dependência de tela ou aparelho |
| `src/core/store` | Estado, persistência local e hooks |
| `src/core/platform` | Exportação, seleção de arquivos e biometria |
| `src/ui` | Design system, gráficos e componentes |
| `src/ui/tour` | Tutorial do Patrick, o castor: roteiro (`chapters.ts`), balão e luz sobre o elemento (`<Spot id>`) |
| `src/app` | Telas e navegação |

O contrato entre as camadas está em [docs/CONTRATO.md](docs/CONTRATO.md).

## Categorias

As que vêm no app estão em `src/core/domain/categories.ts`; as da pessoa têm id `cat-…`, ficam nos dados e sincronizam com o resto. Um id publicado não sai mais da lista, porque há movimentações que o usam. O mesmo vale para os desenhos de `CATEGORY_ICONS` (`src/ui/icons.ts`). As palavras que levam uma compra à categoria estão em `categorize.ts`.

## Publicar na web (Netlify)

`npm run netlify` gera `patrimonio-netlify.zip`. Descompacte e arraste a pasta para o painel do Netlify. No iPhone, abra o endereço no Safari e use Compartilhar → Adicionar à Tela de Início. Os dados ficam só no navegador de cada aparelho.

No Android, o botão Instalar (`src/ui/install.web.ts`) usa o convite do próprio Chrome. A versão nova entra ao abrir ou ao voltar ao app depois de um minuto fora, sem aviso e nunca com algo por salvar (`src/ui/webApp.web.ts`).

## Servidor

`servidor/` é o servidor que a pessoa instala no próprio PC: o app, as contas, a sincronização e o backup diário criptografado, em Node com SQLite embutido. Sem ele o app funciona igual, só que com os dados em um aparelho e sem conta. Decisões, limites e correspondência com a OWASP estão em `servidor/SEGURANCA.md`.

- `npm run servidor` (Node 24.7 ou mais novo, depois de `npm run netlify`) abre o app e a API em `127.0.0.1:8787` e o painel em `127.0.0.1:8788/#chave`, com a chave de `servidor/dados/painel.txt`. Só a primeira porta é publicada, pelo Tailscale Funnel, em um endereço `*.ts.net`.
- No navegador, a conta só existe no endereço do servidor, onde a sessão fica em um cookie que nenhum script lê. A versão do Netlify é a local, sem conta.
- `admin/` é a Central de Administração: usuários, famílias, permissões, segurança e auditoria, só na rede privada. Arquitetura, permissões, migração e volta em `servidor/CENTRAL.md`.
- `npm run servidor:pacote` (depois de `npm run netlify`) gera `patrimonio-servidor-windows.zip`, com instalador, desinstalador e instruções.
- Os dados viram registros `tipo/id` (`src/core/sync/records.ts`). O servidor só aceita quem está na versão mais nova; quem está atrasado recebe as mudanças, junta no aparelho e envia de novo. Campos diferentes do mesmo registro se somam, e entre apagar e editar vale a edição.
- `servidor/test/aparelhos.test.ts` põe duas cópias do app contra o servidor de verdade; `seguranca.test.ts` ataca o servidor.

## O que ainda é demonstração

- **Open Finance**: as conexões são simuladas. Um provedor real entra por `setOpenFinanceProvider`.
- **Assistente**: o Patrick responde com cálculos feitos no aparelho, sem modelo de linguagem. As dúvidas sobre o app e sobre dinheiro ficam em `src/core/domain/guide`; o reconhecimento da pergunta (gíria, erro de digitação, sinônimos) está em `match.ts` e é conferido com as frases de `src/core/__tests__/perguntas.ts`. Tópicos com `law` dependem de regras de dezembro de 2026 e precisam de revisão quando a lei mudar. Um provedor com IA entra por `setAssistantProvider`, sempre por meio de um servidor próprio, para a chave não ficar no app.
- **Selic, CDI e IPCA**: séries 432, 12 e 433 do Banco Central, consultadas ao abrir o app, no máximo uma vez por dia enquanto ele segue aberto (`src/core/platform/bcb.ts`). Em outra hospedagem, libere `api.bcb.gov.br` na `Content-Security-Policy`, como em `public/_headers`. `npm run taxas` renova a tabela que vai dentro do app para a primeira abertura sem internet.
- **Espaços compartilhados**: precisam do servidor. Cada espaço tem as próprias contas, cartões e metas: não há uma visão que some o Pessoal e a Casa. Fotos de comprovante não são sincronizadas.
