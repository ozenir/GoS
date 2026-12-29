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

## Publicar na web (Netlify)

`npm run netlify` gera `patrimonio-netlify.zip`. Descompacte e arraste a pasta para o painel do Netlify. No iPhone, abra o endereço no Safari e use Compartilhar → Adicionar à Tela de Início. Os dados ficam só no navegador de cada aparelho.

## O que ainda é demonstração

- **Open Finance**: as conexões são simuladas. Um provedor real entra por `setOpenFinanceProvider`.
- **Assistente**: o Patrick responde com cálculos feitos no aparelho, sem modelo de linguagem. As dúvidas sobre o app e sobre dinheiro ficam em `src/core/domain/guide`; o reconhecimento da pergunta (gíria, erro de digitação, sinônimos) está em `match.ts` e é conferido com as frases de `src/core/__tests__/perguntas.ts`. Tópicos com `law` dependem de regras de dezembro de 2026 e precisam de revisão quando a lei mudar. Um provedor com IA entra por `setAssistantProvider`, sempre por meio de um servidor próprio, para a chave não ficar no app.
- **Selic, CDI e IPCA**: séries 432, 12 e 433 do Banco Central, consultadas ao abrir o app, no máximo uma vez por dia enquanto ele segue aberto (`src/core/platform/bcb.ts`). Em outra hospedagem, libere `api.bcb.gov.br` na `Content-Security-Policy`, como em `public/_headers`. `npm run taxas` renova a tabela que vai dentro do app para a primeira abertura sem internet.
- **Conta de usuário e sincronização entre aparelhos**: dependem de um servidor, que ainda não existe.
