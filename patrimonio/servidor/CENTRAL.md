# Central de Administração

Ambiente separado do app para cuidar de usuários, famílias e segurança. Fica em `/admin`, na porta 8789, e **só responde neste PC ou na rede privada do Tailscale**. Não existe na internet.

Família é a `organização` que o servidor já tinha. Nenhuma tabela, rota ou tela do app foi trocada: a Central só acrescenta.

## Arquitetura

```
celular da família ── internet ── Funnel 443 ─────────┐
                                                      ├─ 127.0.0.1:8787  app e API
aparelho do admin ── rede privada ── Serve 8443 ──────┼─ 127.0.0.1:8789  Central
navegador deste PC ───────────────────────────────────┴─ 127.0.0.1:8788  painel (chave em arquivo)
```

| Onde | O quê |
|---|---|
| `admin/` | Interface em React, gerada por `npm run central` em `admin/dist`. Não importa nada de `src/`. |
| `src/central/server.ts` | Rotas `/admin/api/*`, com a permissão de cada uma na própria tabela `ROUTES` |
| `src/central/policy.ts` | Permissões, prazos e limites |
| `src/central/admins.ts`, `totp.ts` | Convite, entrada, autenticador, sessões e administradores |
| `src/central/people.ts`, `actions.ts` | Consultas e mudanças sobre usuários, famílias e sessões |
| `src/central/trail.ts` | Auditoria encadeada |
| `src/standing.ts` | O que o app consulta para saber se uma conta pode entrar |

## Quem entra

- **Primeiro Super Admin**: só pelo painel do PC, com um link de uso único que vale 1 hora. Não há cadastro público, e nenhuma conta do app vira administrador da Central: são cadastros diferentes.
- **Os outros**: convite de um Super Admin, válido por 24 horas.
- **Entrada**: usuário, senha de 12 caracteres ou mais (Argon2id) e código do autenticador (RFC 6238), obrigatório para todos. Um código não serve duas vezes. Dez códigos de recuperação, guardados só como hash.
- **Sessão**: cookie `__Host-` HttpOnly, Secure e SameSite=Strict. Acaba com 15 minutos sem uso ou 8 horas no total. Para agir, o código é pedido de novo a cada 10 minutos.
- **Força bruta**: espera crescente por conta e por endereço, sem revelar se o usuário existe. O cálculo da senha tem fila própria: um ataque ao app não tranca a Central, nem o contrário.

## Perfis e permissões

| | Super Admin | Administrador | Administrador familiar | Usuário |
|---|---|---|---|---|
| Entra na Central | sim | sim | | |
| Visão geral, usuários, famílias, sessões, segurança, auditoria, configurações | tudo | o que foi marcado | | |
| Administradores e permissões | sim | | | |
| Pessoas da própria família, pelo app | | | sim | |
| Finanças de outra pessoa | não | não | não | não |

As permissões são `modulo:ver`, `modulo:agir` e `usuarios:excluir`, lidas do banco a cada pedido. A tela esconde o que não serve; quem recusa é o servidor. Ninguém muda a si mesmo, e o último Super Admin não pode ser removido, bloqueado nem rebaixado.

## Situações de uma conta

| Situação | Fim | Quem desfaz |
|---|---|---|
| Suspensa | na data marcada, sozinha | Central |
| Desativada | sem prazo | Central |
| Bloqueada | sem prazo, por segurança | Central |
| Bloqueada pela família | sem prazo | família |
| Família suspensa | sem prazo | Central |
| Em exclusão | apagada em 7 dias | Central, até lá |

Toda mudança que impede o acesso encerra as sessões na hora. Quem é retirado de uma família ganha uma só sua, com as finanças pessoais intactas, e perde os espaços compartilhados da antiga.

**Ativa no período** é quem abriu o app nos últimos 7, 30, 90 ou 365 dias. **Conectada** é quem tem sessão aberta, em uso ou não. O uso por dia começa a ser contado na instalação desta versão.

## Isolamento das finanças

A Central usa uma conexão própria com o banco. O autorizador do SQLite (`fence`, em `db.ts`) recusa nela qualquer leitura ou escrita em `registros` e `historico`, a leitura de `contas.senha`, `ATTACH` e mudança de estrutura. Um erro de programação na Central vira falha, não vazamento. O conteúdo financeiro também está cifrado por espaço.

## Auditoria

Cada registro guarda quem, o quê, sobre quem, quando, resultado, endereço, aparelho e identificador do pedido (o mesmo do cabeçalho `X-Pedido`). Recusas e consultas de detalhes também entram. Nunca guarda senha, código, chave nem o que foi digitado em campo recusado.

Cada linha leva um HMAC que inclui o da anterior, com chave derivada da chave-mestra, e gatilhos no banco recusam alterar e apagar. A tela confere a sequência inteira. Não há rota que apague auditoria.

## Banco: migração e volta

A versão 3 só cria tabelas e gatilhos novos, sem alterar nem apagar nada. Antes de aplicar, o servidor faz e confere um backup `patrimonio-<dia>-versao2.backup`; se o backup falhar, a migração não acontece.

Para voltar à versão anterior do servidor no Windows:

1. Abra `arquivos\windows\voltar-versao.bat` do pacote atual. Ele para o servidor, faz um backup e desfaz a versão 3.
2. Abra o `instalar.bat` do pacote antigo.

Contas, sessões e finanças ficam. Administradores da Central, suspensões e a auditoria dela saem do banco e continuam no backup.

## Backup

Restaurar um backup não desfaz decisões da Central: administradores, bloqueios, exclusões marcadas e auditoria atuais são levados para o banco restaurado, e a restauração fica registrada.

## Recuperar o acesso

| Perdeu | Caminho |
|---|---|
| O celular | Um código de recuperação no lugar do código do autenticador. Depois, peça para refazer o acesso. |
| O celular e os códigos | Outro Super Admin: Administradores > Refazer acesso |
| Tudo, e não há outro Super Admin | Painel no PC > Central de Administração > Refazer senha e autenticador |

## Operações

- `npm run central` gera a interface. `npm run servidor:pacote` já faz isso.
- `PATRIMONIO_CENTRAL` muda a porta local.
- O instalador publica com `tailscale serve --bg --https=8443 8789` e confere que a porta não está no Funnel. Se não der, a Central continua abrindo no próprio PC.
- O endereço privado fica em `dados\endereco-central.txt`. Um pedido por outro nome, sem a identidade que o Tailscale acrescenta, ou vindo do Funnel, é recusado antes de qualquer rota.

## Limites conhecidos

- Quem administra o Windows alcança a chave-mestra e o arquivo do banco. A sequência assinada denuncia linhas alteradas ou retiradas do meio, mas não a troca do banco inteiro por uma cópia antiga e válida.
- Qualquer pessoa da sua rede Tailscale chega à tela de entrada. Quem barra é a senha com o autenticador.
- Aparelhos com etiqueta (tag) no Tailscale não têm identidade de pessoa e são recusados.
- O código do autenticador pode ser roubado por um site falso. Chaves de acesso (passkeys) seriam mais fortes.
- Contagens e filtros foram feitos para centenas ou milhares de contas em um PC, não para um serviço grande.
- Não houve auditoria independente nem teste de invasão por terceiros.

## Testes

`test/central-acesso.test.ts` cobre rede privada, entrada, autenticador, repetição de código, força bruta, prazos, convites, permissão de cada rota, isolamento e auditoria. `test/central-gestao.test.ts` cobre usuários, famílias, exclusão, restauração, migração e volta. `servidor-windows.yml` instala, atualiza, volta uma versão e reinstala em um Windows limpo.
