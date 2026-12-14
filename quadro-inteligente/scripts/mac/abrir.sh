#!/bin/bash
# Quadro Inteligente - o que acontece ao clicar no ícone (macOS).
#
#   1. Procura versão nova no GitHub. Se houver, pergunta numa janela (com a lista do que mudou)
#      se deve baixar agora: "Atualizar" abre o Terminal, baixa, instala e reinicia o sistema.
#   2. "Agora não" (ou nenhuma versão nova, ou sem internet): abre o sistema como está — só o
#      navegador, se ele já está rodando; senão o Terminal o inicia, sem atualizar.
#
# A pergunta se repete a cada clique enquanto houver versão nova não instalada.
# Tudo fica dentro de main(): a atualização pode substituir este arquivo enquanto ele roda.

main() {
  set -u
  cd "$(dirname "$0")/../.." || exit 1
  local url="http://127.0.0.1:8787"
  export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"

  QI_DIR="$(pwd)" bash scripts/mac/instalar.sh --perguntar
  if [ $? -eq 0 ]; then
    open -a Terminal scripts/mac/atualizar.command
    return 0
  fi

  if curl -fs -m 2 -o /dev/null "$url/api/health" && [ "$(cat .compilado 2>/dev/null)" = "$(cat .versao 2>/dev/null)" ]; then
    open "$url"
  else
    open -a Terminal scripts/mac/iniciar-sem-atualizar.command
  fi
}

main "$@"; exit $?
