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
| `src/central/trail.ts`, `export.ts` | Auditoria encadeada e planilhas |
| `src/central/watch.ts`, `health.ts`, `alerts.ts` | Vigia de cada minuto: medições, alertas e avisos por e-mail |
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

## Alertas

O vigia roda a cada minuto dentro do próprio servidor. Há dois tipos:

- **Condição**: abre uma vez, fecha sozinha quando acaba e não pode ser dispensada. Backup atrasado ou com falha, disco abaixo de 5 GB (grave abaixo de 1 GB), memória livre abaixo de 5%, endereço do app sem responder a três testes, erros internos, envio de e-mail com defeito, auditoria alterada, registro do Patrick alterado, dez senhas erradas em uma hora contra uma conta, vinte de um mesmo endereço e cinco contra a Central.
- **Fato**: fica até alguém marcar como visto, e a auditoria guarda quem marcou. Servidor fora do ar, administrador criado, recuperado, removido ou promovido, entrada de um aparelho novo, exclusão marcada, chave de sessão repetida, planilha baixada, backup restaurado, chave trocada, IA pausada em uma conta, endereço falso chamado e texto suspeito no nome de um lançamento.

Cada pessoa vê e recebe só os alertas dos módulos que pode ver, e os da própria conta. O e-mail é cadastrado em Minha conta e só vale depois de confirmado por código. As novidades de uma volta vão juntas em uma mensagem, com no máximo 12 envios por hora.

## Segurança do Patrick

Tentativas de enganar a IA, contas em observação, histórico e ajustes. Ver pede `seguranca:ver`; ajustar e liberar uma conta pedem `seguranca:agir` e o código do autenticador, e ficam na auditoria. O texto das perguntas não é guardado. Detalhes em [SEGURANCA-IA.md](SEGURANCA-IA.md).

## Saúde

A cada 5 minutos o servidor mede processador, memória, disco, tamanho do banco, pedidos, erros, tempo de resposta e se o endereço do app responde. As medições ficam 35 dias. Mais de 12 minutos sem medir conta como fora do ar.

## Planilhas

Usuários e auditoria podem ser baixados em CSV com os filtros da tela, até 20 mil linhas. Pedem código recente, entram na auditoria e viram alerta. Textos que o Excel executaria como fórmula são neutralizados. Não há finanças em nenhuma delas.

## Troca de chaves

- **Recuperação** (abre os backups): painel do PC > Backup automático > Trocar a chave. Os backups deste PC e da segunda pasta são refeitos com a nova. Se faltar luz no meio, a troca termina na próxima abertura. Cópias guardadas em outro lugar continuam com a antiga.
- **Painel** (vai no atalho): muda toda vez que o instalador roda.
- **Chave-mestra** (cifra os dados no banco): não há troca.

## Banco: migração e volta

As versões 3 (Central), 4 (alertas e medições) e 5 (segurança do Patrick) só criam tabelas e gatilhos novos, sem alterar nem apagar nada. Antes de aplicar, o servidor faz e confere um backup `patrimonio-<dia>-versao<atual>.backup`; se o backup falhar, a migração não acontece.

Para voltar à versão anterior do servidor no Windows:

1. Abra `arquivos\windows\voltar-versao.bat` do pacote atual. Ele para o servidor, faz um backup e desfaz a última versão.
2. Abra o `instalar.bat` do pacote antigo.

Contas, sessões, finanças, administradores, suspensões, auditoria, alertas e medições ficam. O histórico de segurança do Patrick sai do banco e continua no backup.

## Backup

Restaurar um backup não desfaz decisões da Central: administradores, bloqueios, exclusões marcadas, auditoria, alertas, medições e a segurança do Patrick atuais são levados para o banco restaurado, e a restauração fica registrada.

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
- O vigia roda no mesmo PC: com ele desligado ou sem internet, nenhum aviso sai na hora. A queda só é contada quando o servidor volta. O teste do endereço também sai deste PC e não prova que o app abre de fora.
- Qualquer pessoa da sua rede Tailscale chega à tela de entrada. Quem barra é a senha com o autenticador.
- Aparelhos com etiqueta (tag) no Tailscale não têm identidade de pessoa e são recusados.
- O código do autenticador pode ser roubado por um site falso. Chaves de acesso (passkeys) seriam mais fortes.
- Contagens e filtros foram feitos para centenas ou milhares de contas em um PC, não para um serviço grande.
- Não houve auditoria independente nem teste de invasão por terceiros.

## Testes

`test/central-acesso.test.ts` cobre rede privada, entrada, autenticador, repetição de código, força bruta, prazos, convites, permissão de cada rota, isolamento e auditoria. `test/central-gestao.test.ts` cobre usuários, famílias, exclusão, restauração, migração e volta. `test/central-vigia.test.ts` cobre alertas, e-mails, medições, planilhas e troca de chaves. `test/guarda-servidor.test.ts` cobre a área do Patrick. `servidor-windows.yml` instala, atualiza, volta uma versão e reinstala em um Windows limpo.
