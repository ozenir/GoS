#!/bin/bash
# Quadro Inteligente - aberto pelo ícone depois que você escolhe "Atualizar":
# baixa a versão nova, instala, reinicia o sistema e abre o navegador.
QI_ATUALIZAR=1 exec /bin/bash "$(dirname "$0")/iniciar.command" "$@"
