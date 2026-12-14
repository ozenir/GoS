#!/bin/bash
# Quadro Inteligente - aberto pelo ícone quando não há versão nova (ou você escolheu "Agora não"):
# inicia o sistema como está, sem baixar nada, e abre o navegador.
QI_SEM_ATUALIZAR=1 exec /bin/bash "$(dirname "$0")/iniciar.command" "$@"
