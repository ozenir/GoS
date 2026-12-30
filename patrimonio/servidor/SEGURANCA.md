# Segurança do servidor

Como a autenticação funciona, por que foi feita assim e o que ela não cobre. Os números ficam em `src/policy.ts`.

## O que havia e o que mudou

O app (Expo, um código para iOS, Android e web) guardava tudo no aparelho. O servidor (Node, SQLite, sem framework) roda no PC da pessoa, publicado por um túnel HTTPS do Tailscale, e só sincronizava, com uma chave que o navegador guardava em `localStorage`.

| Antes | Agora | Motivo |
|---|---|---|
| App no Netlify, servidor em outro domínio | O servidor entrega o app na mesma origem | O Safari bloqueia cookies de terceiros. Com duas origens, só restaria guardar a chave ao alcance de scripts |
| Chave em `localStorage` | Cookie `__Host-` HttpOnly, Secure, SameSite=Strict. No celular, Keychain ou Keystore | Um script injetado não consegue ler a sessão |
| scrypt | Argon2id, 64 MiB, 3 passadas | Pedido do projeto, acima do mínimo da OWASP (19 MiB, 2 passadas) |
| Dados em texto no banco | AES-256-GCM, uma chave por espaço | Uma cópia do arquivo do banco não revela as finanças |
| Uma função só | Administrador, gerente e usuário, por organização | Uso com mais pessoas |

Sem servidor, o app continua como era: local e sem conta.

```
navegador ── cookie ──┐
                      ├─ HTTPS (Tailscale Funnel) ─ 127.0.0.1:8787  app + /v1 ─ SQLite
celular ── Bearer ────┘
PC da pessoa ─ chave do atalho ─ 127.0.0.1:8788  painel (nunca publicado)
```

| Arquivo | Papel |
|---|---|
| `api.ts` | Tabela de rotas: cada uma declara a permissão, se pede a senha de novo e o tamanho máximo |
| `accounts.ts`, `team.ts` | Conta própria; pessoas da organização |
| `sessions.ts`, `limits.ts`, `hash.ts`, `password.ts` | Sessões, bloqueio progressivo, Argon2id, regra de senha (a mesma no app) |
| `vault.ts`, `audit.ts`, `backup.ts`, `mail.ts` | Criptografia, auditoria, backup, e-mail |
| `brain.ts`, `prompt.ts`, `patrick.ts` | IA do Patrick: o motor, as instruções e as rotas |
| `guarda/` | Proteção da IA contra manipulação: [SEGURANCA-IA.md](SEGURANCA-IA.md) |

## Credenciais

- **Senha**: de 12 a 128 caracteres, sem exigir símbolos. Recusa palavras comuns, sequências, repetições e o nome da conta. Nunca vai para o banco, registro ou e-mail; só o hash, com sal próprio. Se o custo subir, o hash é refeito na entrada seguinte. A lista de senhas comuns é local e curta: não há consulta a bases de vazamentos.
- **Bloqueio progressivo**: 5 erros livres por conta e endereço de rede; depois a espera dobra até 1 hora. Há limites próprios por conta (20, até 15 minutos) e por endereço (30, até 1 hora). O teto da conta é baixo para que um estranho não consiga trancar a pessoa do lado de fora. O erro é contado antes de conferir a senha, então pedidos simultâneos não escapam, e a contagem sobrevive a reinícios.
- **Enumeração**: conta inexistente, senha errada e conta bloqueada com senha errada recebem a mesma resposta, com o mesmo cálculo de hash. "Esqueci minha senha" responde sempre igual, antes de procurar a conta. O cadastro só diz que um nome existe a quem tem um convite válido.

## Sessões

| | Manter conectado e app | Navegador comum |
|---|---|---|
| Sem uso | 30 dias | 2 horas |
| Prazo máximo | 90 dias | 12 horas |
| Troca da chave | todo dia | toda hora |

- O banco guarda só o SHA-256 da chave (256 bits aleatórios).
- **Fixação**: entrar, confirmar a senha e trocar a senha criam chave nova; a que veio no pedido é encerrada.
- **Sequestro**: a chave é trocada com o uso. Se a antiga reaparecer depois de 60 segundos da nova já usada, a sessão é encerrada. Isso limita uma cópia da chave, mas não a impede de funcionar até a troca seguinte.
- **CSRF**: SameSite=Strict, mais o cabeçalho `X-Patrimonio`, `Origin` conhecido e `Sec-Fetch-Site`. Não há CORS.
- **XSS**: CSP só com scripts do próprio servidor, sem `eval`; o app não insere HTML; respostas da API são JSON com `nosniff`.
- **SQL**: só consultas com parâmetros.
- Ações sensíveis pedem a senha de novo depois de 10 minutos.
- Desconectar um aparelho apaga a cópia dos dados dele assim que ele falar com o servidor. Um aparelho que nunca mais se conectar não apaga nada.
- Sair, no navegador, envia o que falta e apaga a cópia local. Sem "Manter conectado", ela é apagada na abertura seguinte.

## Confirmação de e-mail

Com o envio ligado, a conta nova exige e-mail e recebe um link de 24 horas, guardado como hash, uma vez só. Pedir outro cancela o anterior, no máximo 5 por hora. A conta funciona antes de confirmar, mas o e-mail só serve para entrar e recuperar a senha depois. Confirmar exige um toque na tela: programas que abrem links sozinhos não confirmam nada.

## Recuperação de senha

Link com 256 bits aleatórios, guardado como hash, uma vez só, 30 minutos, no máximo 3 por hora. Só vai para e-mail confirmado. O código vem depois do `#`, que não chega a servidores nem a registros, e sai da barra de endereço ao abrir. Trocar a senha encerra todas as sessões e avisa por e-mail. Sem SMTP configurado, quem tem o painel gera um código de uso único.

## IA do Patrick

Opcional, instalada à parte por `instalar-ia.bat`. Um modelo aberto roda no próprio PC; nenhuma pergunta vai para a internet. As camadas contra manipulação, os ajustes e os testes estão em [SEGURANCA-IA.md](SEGURANCA-IA.md).

```
app ─ pergunta + resumo calculado pelo app ─ /v1/patrick/* ─ llama-server (127.0.0.1, porta e chave sorteadas) ─ texto
```

- **Dois passos**: a IA escolhe até 4 perguntas (`plano`, em JSON com formato obrigatório), o app as responde com seus próprios cálculos, e a IA escreve com esses números (`resposta`).
- **Números**: o servidor e o app conferem cada valor em reais e cada porcentagem do texto contra o que o app calculou. Um número sem origem faz a IA tentar de novo uma vez; se insistir, vale a resposta pronta. A conferência não pega uma conclusão errada tirada de números certos: por isso toda resposta traz o aviso de que ela pode errar.
- **Sem poderes**: a IA não lê o banco, não chama rotas e não registra nada. Um texto malicioso no nome de uma compra podia fazer a IA repetir uma ordem de golpe, como ligar para um número falso. Desde a 1.12.0, os nomes chegam a ela limpos e uma resposta com telefone, link, e-mail, documento ou pedido de senha não sai do servidor.
- **Acesso**: só quem entrou, cerca de 60 perguntas por hora por conta, uma de cada vez, com fila de 4 e no máximo 2 lugares por conta.
- **Privacidade**: o servidor não grava nem anota perguntas e respostas. De uma tentativa de ataque fica só o tipo, a pontuação e o que foi feito. A conversa some ao fechar a tela. O texto passa pela memória do motor, que fecha depois de 10 minutos parado e devolve a placa de vídeo. Quem tem poder de administrador no PC poderia inspecionar essa memória.
- **Arquivos**: motor e modelo têm o SHA-256 conferido no instalador e ficam em pastas em que só administradores escrevem. O motor roda com a mesma conta sem poderes do servidor, em um processo separado: se cair, o app continua.

## Funções

| Permissão | Usuário | Gerente | Administrador |
|---|---|---|---|
| Próprios dados e conta | sim | sim | sim |
| Ver, convidar, bloquear e desconectar usuários | | sim | sim |
| Mudar funções, excluir contas, ver auditoria | | | sim |

A conferência é no servidor, a cada pedido, pela função atual no banco. Gerente não age sobre gerente nem administrador. Conta de outra organização responde como inexistente. O último administrador não pode sair. Nenhuma função lê as finanças de outra pessoa.

Acima das famílias está a [Central de Administração](CENTRAL.md), com cadastro, sessão e auditoria próprios. Nem ela lê finanças.

### Espaços compartilhados

| | Só vê | Vê e lança | Responsável |
|---|---|---|---|
| Ler o espaço, sair dele | sim | sim | sim |
| Registrar, corrigir, excluir registros | | sim | sim |
| Convidar, mudar acesso, retirar pessoas, renomear, excluir | | | sim |

- O acesso é lido do banco a cada pedido. Quem não participa recebe a mesma resposta de um espaço que não existe, inclusive quem administra o servidor.
- Quem registrou vem da sessão, não do que o aparelho envia.
- O convite é de uso único, vale 24 horas e deixa de valer se quem convidou perde o acesso. Convidar, mudar acesso, retirar e excluir pedem a senha recente e vão para a auditoria.
- Quem é retirado perde o acesso na hora. A cópia no aparelho sai na próxima conexão: o que a pessoa já viu, copiou ou exportou não volta.
- Restaurar um backup antigo não devolve o acesso a quem saiu.
- Ao excluir a conta, os espaços de uma pessoa só são apagados; nos demais, outra pessoa vira responsável e os registros continuam, sem o autor.

## LGPD

- **Coleta**: usuário, senha (hash), e-mail (obrigatório só com o envio ligado), endereço de rede e nome do aparelho, para segurança. As finanças são as que a pessoa lança.
- **Direitos**: baixar tudo e excluir a conta, pelo app. Uma lista de exclusões impede que um backup antigo traga a conta de volta.
- **Retenção**: auditoria 184 dias, alertas resolvidos 365 dias, sessões encerradas 90 dias, histórico de registros apagados 90 dias. Os backups são descartados aos poucos e, até lá, guardam uma cópia criptografada.
- **Auditoria**: entradas, recusas, saídas, recuperações, senha, e-mail, funções, bloqueios, sessões, exportações e exclusões. Sem senhas, chaves nem o que foi digitado. Gatilhos no banco recusam alterar, ou apagar antes do prazo.
- Quem oferece o servidor a outras pessoas passa a ser responsável pelos dados delas. Uso comercial pede ainda política de privacidade, base legal, canal de atendimento e plano de incidentes: isso não é código e não está aqui.

## Correspondência com a OWASP

| ASVS 5.0 | Onde | Teste em `test/seguranca.test.ts` |
|---|---|---|
| 6.2.1, 6.2.4, 6.2.9 senha | `password.ts` | regra de senha |
| 6.3.1 força bruta sem trancar a pessoa | `limits.ts` | força bruta |
| 7.2.3, 7.2.4 chave aleatória e renovada | `sessions.ts` | sessões |
| 7.3.1, 7.3.2 prazos | `policy.ts` | acabam por falta de uso e por idade |
| 7.4.1 a 7.4.3 encerramento | `sessions.ts` | sair, trocar a senha |
| 7.5.1, 7.5.2 senha de novo | `api.ts` | ações sensíveis |
| 8.2.1, 8.2.2, 8.3.1 autorização no servidor | `api.ts`, `team.ts` | funções; outras pessoas |
| 8.4.1 separação entre organizações e espaços | `team.ts`, `spaces.ts` | uma organização não alcança a outra; `test/espacos.test.ts` |
| 16.2.5, 16.3.1, 16.3.2, 16.4.2 registros | `audit.ts` | auditoria |

| Top 10 (2021) | Resposta |
|---|---|
| A01 Controle de acesso | Rotas fechadas por padrão; um teste falha se uma nova ficar aberta |
| A02 Criptografia | TLS no túnel, Argon2id, AES-256-GCM |
| A03 Injeção | Parâmetros no SQL, CSP, saída em JSON |
| A04, A05 Projeto e configuração | Painel separado e local; serviço sem privilégios; cabeçalhos restritos |
| A06 Componentes | Duas dependências no servidor (`nodemailer`, `qrcode-generator`); Node com SHA-256 conferido |
| A07 Autenticação | Seções acima |
| A08 Integridade | Backups autenticados; registros amarrados ao dono |
| A09 Registros | Auditoria e avisos por e-mail |
| A10 SSRF | O servidor só se conecta ao SMTP que o painel informou e ao próprio endereço público, gravado pelo instalador, sem seguir desvios |

É uma conferência feita junto com o código, não uma auditoria independente nem um teste de invasão.

## Limites conhecidos

- **As contas do app não têm segundo fator.** Só a [Central de Administração](CENTRAL.md) exige.
- **Quem administra o Windows alcança a chave-mestra**, que fica no mesmo PC que o banco. A criptografia protege cópias do banco e backups, não o PC ligado. O BitLocker cobre o roubo do disco.
- Os dados no aparelho e no navegador dependem do bloqueio do aparelho.
- Um processo e um SQLite: serve bem a uma família ou equipe pequena. Para muitos clientes, o caminho é um servidor alugado com PostgreSQL. A separação por organização e o contrato da API continuam valendo.
- O atalho do painel leva a chave dele. Quem usa a conta do Windows de quem instalou administra o servidor.

## Testes

```bash
npm test
```

Precisa do Node 24.7 ou mais novo. `servidor-windows.yml` instala, usa, atualiza e remove o pacote em um Windows limpo.
