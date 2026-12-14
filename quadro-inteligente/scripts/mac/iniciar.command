#!/bin/bash
# Quadro Inteligente - prepara e inicia o sistema em segundo plano (macOS).
# Aberto pelo ícone quando é preciso atualizar ou iniciar: baixa a versão mais recente (se o
# professor aceitou), instala dependências, compila, inicia o servidor sem depender desta
# janela e abre o navegador. No fim, esta janela pode ser fechada; o sistema continua rodando.
#
# Para encerrar o sistema:  bash ~/QuadroInteligente/scripts/mac/iniciar.command --parar
#
# Tudo fica dentro de main(): a atualização pode substituir este arquivo enquanto ele roda.

main() {
  set -u
  cd "$(dirname "$0")/../.." || exit 1
  DEST="$(pwd)"
  PORT=8787
  URL="http://127.0.0.1:$PORT"
  export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
  printf '\033]0;Quadro Inteligente\007'

  if [ "${1:-}" = "--parar" ]; then
    parar && say "Quadro Inteligente encerrado."
    return 0
  fi

  echo ""
  say "Quadro Inteligente"
  say "-----------------------------------------"

  if ! command -v node >/dev/null 2>&1; then
    open "https://nodejs.org/pt"
    erro "Node.js não encontrado. Instale a versão LTS (a página foi aberta) e clique no ícone de novo."
    return 1
  fi

  # 1. Versão mais recente — só com o "sim" do professor. Pelo ícone, a pergunta já foi feita
  #    (scripts/mac/abrir.sh abre atualizar.command ou iniciar-sem-atualizar.command); aberto
  #    de outro jeito, pergunta aqui.
  local updated=0 baixar=0
  QI_DIR="$DEST" bash scripts/mac/instalar.sh --icone
  if [ -n "${QI_ATUALIZAR:-}" ]; then
    baixar=1
  elif [ -z "${QI_SEM_ATUALIZAR:-}" ]; then
    QI_DIR="$DEST" bash scripts/mac/instalar.sh --perguntar && baixar=1
  fi
  if [ "$baixar" = 1 ]; then
    QI_DIR="$DEST" bash scripts/mac/instalar.sh --atualizar
    [ $? -eq 10 ] && updated=1
  fi

  # 2. Já está rodando e nada mudou: só abre o navegador
  if [ "$updated" = 0 ] && rodando && [ "$(cat .compilado 2>/dev/null)" = "$(cat .versao 2>/dev/null)" ]; then
    abrir
    return 0
  fi
  parar

  # 3. Dependências
  if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
    say "Instalando dependências (só na primeira vez ou após atualizar)..."
    npm install --no-audit --no-fund || { erro "Falha ao instalar as dependências."; return 1; }
  fi

  # 4. Chave da API
  if [ ! -f server/.env ]; then
    cp .env.example server/.env
    echo ""
    say "Para preparar aulas novas, o sistema precisa da sua chave da API da Anthropic."
    say "Cole a chave abaixo e tecle Enter (ou só Enter para pular; dá para colocar depois em server/.env):"
    local key=""
    read -r -p "  Chave: " key < /dev/tty
    key="$(printf '%s' "$key" | tr -d '[:space:]')"
    if [ -n "$key" ]; then
      sed -i '' "s|^ANTHROPIC_API_KEY=.*|ANTHROPIC_API_KEY=$key|" server/.env
      say "Chave salva."
    fi
  fi

  # 5. Compila a versão atual (só quando mudou)
  if [ "$(cat .compilado 2>/dev/null)" != "$(cat .versao 2>/dev/null)" ] || [ ! -f server/dist/index.js ] || [ ! -f web/dist/index.html ]; then
    say "Preparando a versão nova (leva alguns segundos)..."
    npm run build >/dev/null 2>quadro-build.log || { erro "Falha ao compilar. Detalhes em $DEST/quadro-build.log"; return 1; }
    cat .versao > .compilado 2>/dev/null
  fi

  # 6. Inicia em segundo plano, sem depender desta janela
  say "Iniciando..."
  # Sessão própria (setsid via perl, que vem no macOS): fechar o Terminal não derruba o servidor.
  (
    cd server || exit 1
    export PORT
    if command -v perl >/dev/null 2>&1; then
      exec perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV or die' nohup node --env-file-if-exists=.env dist/index.js
    fi
    exec nohup node --env-file-if-exists=.env dist/index.js
  ) >> "$DEST/quadro.log" 2>&1 < /dev/null &
  disown 2>/dev/null
  local i
  for i in $(seq 1 40); do
    rodando && break
    sleep 0.5
  done
  if ! rodando; then
    echo ""
    tail -n 15 quadro.log
    erro "O sistema não iniciou (acima, as últimas linhas de $DEST/quadro.log)."
    return 1
  fi
  abrir
}

say() { printf '  %s\n' "$*"; }
erro() {
  printf '\n  %s\n\n' "$*" >&2
  read -r -p "  Pressione Enter para fechar" _ < /dev/tty
}
rodando() { curl -fs -m 2 -o /dev/null "$URL/api/health"; }
parar() {
  local pids
  pids="$(lsof -ti "tcp:$PORT" -sTCP:LISTEN 2>/dev/null)"
  [ -n "$pids" ] || return 0
  say "Encerrando a versão em execução..."
  kill $pids 2>/dev/null
  sleep 1
}
abrir() {
  open "$URL"
  echo ""
  say "Pronto! O sistema está aberto no navegador: $URL"
  say "Esta janela já pode ser fechada; o sistema continua rodando."
  echo ""
}

main "$@"; exit $?
