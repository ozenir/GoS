#!/bin/bash
# Clique duas vezes para iniciar o Quadro Inteligente (macOS)
cd "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
echo ""
echo "  Quadro Inteligente"
echo "  -----------------------------------------"

# Instalado pelo scripts/mac/instalar.sh: baixa a versão mais recente antes de iniciar
# e recomeça com o lançador novo (cópias do Git não são tocadas).
if [ -f .atualizacao-automatica ] && [ -z "${QI_ATUALIZADO:-}" ]; then
  QI_DIR="$(pwd)" bash scripts/mac/instalar.sh --atualizar
  export QI_ATUALIZADO=1
  exec bash "$(pwd)/Quadro Inteligente.command"
fi

if ! command -v node >/dev/null 2>&1; then
  open "https://nodejs.org/pt"
  echo "Node.js não encontrado. Instale a versão LTS (a página foi aberta) e execute de novo."
  read -r -p "Pressione Enter para fechar"; exit 1
fi
IFS=. read -r MAJ MIN _ <<< "$(node -v | tr -d v)"
if [ "$MAJ" -lt 22 ] || { [ "$MAJ" -eq 22 ] && [ "$MIN" -lt 13 ]; }; then
  echo "Seu Node.js é $(node -v). Instale a versão 22.13 ou mais nova em https://nodejs.org"
  read -r -p "Pressione Enter para fechar"; exit 1
fi

if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "  Instalando dependências (só na primeira vez ou após atualizar)..."
  npm install || { read -r -p "Falha ao instalar. Pressione Enter para fechar"; exit 1; }
fi

if [ ! -f server/.env ]; then
  cp .env.example server/.env
  echo "  Arquivo server/.env criado: coloque sua ANTHROPIC_API_KEY nele, salve e feche."
  open -W -e server/.env
fi

( for _ in $(seq 1 90); do
    if curl -s -o /dev/null http://localhost:5173; then open "http://localhost:5173"; break; fi
    sleep 1
  done ) &

echo "  Iniciando em http://localhost:5173  (feche esta janela para encerrar)"
echo ""
npm run dev
