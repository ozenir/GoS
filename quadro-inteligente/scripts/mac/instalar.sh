#!/bin/bash
# Quadro Inteligente - instalador e atualizador para macOS.
#
# Instalar (ou reinstalar) com um único comando no Terminal:
#   curl -fsSL https://raw.githubusercontent.com/ozenir/GoS/claude/admiring-franklin-3al4ux/quadro-inteligente/scripts/mac/instalar.sh | bash
#
# O que ele faz:
#   1. instala o Node.js, se faltar (pede a senha do Mac);
#   2. baixa a versão mais recente para ~/QuadroInteligente (aulas salvas e server/.env são preservados);
#   3. cria o aplicativo "Quadro Inteligente" (com ícone) em ~/Applications e um atalho na Mesa;
#   4. abre o sistema.
#
# Modos usados pelo ícone:
#   --perguntar   se há versão nova, pergunta numa janela se deve baixar: sai com 0 se o
#                 professor aceitou, 2 se recusou e 1 se não há versão nova (ou está sem internet)
#   --verificar   sai com 0 se há versão nova no GitHub (1 se não há ou se está sem internet)
#   --atualizar   baixa a versão nova, se houver; sai com 10 quando atualizou
#   --icone       põe no aplicativo do ícone o lançador desta versão
#
# Todo o script fica dentro de main(): o bash lê a função inteira antes de executar,
# então a atualização pode substituir este arquivo enquanto ele roda.

main() {
  set -u
  REPO="ozenir/GoS"
  DEFAULT_BRANCH="claude/admiring-franklin-3al4ux"
  DEST="${QI_DIR:-$HOME/QuadroInteligente}"
  MARKER="$DEST/.atualizacao-automatica"
  VERSION_FILE="$DEST/.versao"
  APP="$HOME/Applications/Quadro Inteligente.app"
  MODE="${1:-instalar}"
  tmp=""
  trap 'rm -rf "$tmp"' EXIT

  BRANCH="${QI_BRANCH:-}"
  if [ -z "$BRANCH" ] && [ -f "$MARKER" ]; then BRANCH="$(head -n 1 "$MARKER" | tr -d '[:space:]')"; fi
  BRANCH="${BRANCH:-$DEFAULT_BRANCH}"

  case "$MODE" in
    --perguntar)
      atualizar_icone
      local remote
      remote="$(remote_version)" || return 1
      [ "$remote" != "$(cat "$VERSION_FILE" 2>/dev/null)" ] || return 1
      perguntar && return 0
      return 2
      ;;
    --icone)
      atualizar_icone
      return 0
      ;;
    --verificar)
      # (o lançador antigo do ícone usa este modo: aproveita para trocá-lo pelo novo)
      atualizar_icone
      local remote
      remote="$(remote_version)" || return 1
      [ "$remote" != "$(cat "$VERSION_FILE" 2>/dev/null)" ]
      return
      ;;
    --atualizar)
      atualizar
      return
      ;;
  esac
  instalar
}

say() { printf '  %s\n' "$*"; }

# Commit mais recente da branch no GitHub (só o identificador; rápido).
remote_version() {
  local sha
  sha="$(curl -fsS -m 8 -H "Accept: application/vnd.github.sha" \
    "https://api.github.com/repos/$REPO/commits/${BRANCH//\//%2F}" 2>/dev/null | head -c 40)"
  [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || return 1
  echo "$sha"
}

# O que mudou desde a versão instalada: títulos dos commits mais novos (até 5, um por linha).
novidades() {
  local here json
  here="$(cat "$VERSION_FILE" 2>/dev/null)"
  json="$(mktemp)" || return 0
  if curl -fsS -m 8 "https://api.github.com/repos/$REPO/commits?sha=${BRANCH//\//%2F}&per_page=20" -o "$json" 2>/dev/null; then
    QI_JSON="$json" QI_AQUI="$here" osascript -l JavaScript \
      -e 'ObjC.import("Foundation"); ObjC.import("stdlib");' \
      -e 'const txt = $.NSString.stringWithContentsOfFileEncodingError($.getenv("QI_JSON"), $.NSUTF8StringEncoding, null).js;' \
      -e 'const here = $.getenv("QI_AQUI") || ""; const out = [];' \
      -e 'for (const c of JSON.parse(txt)) { if (c.sha === here) break; const t = c.commit.message.split("\n")[0]; if (/^Merge /.test(t)) continue; out.push(t.length > 80 ? t.slice(0, 79) + "…" : t); }' \
      -e 'out.slice(0, 5).join("\n")' 2>/dev/null
  fi
  rm -f "$json"
}

# Janela "Há uma versão nova": sai com 0 se o professor escolheu "Atualizar".
perguntar() {
  local lista msg resposta l
  lista="$(novidades)"
  msg="Há uma versão nova do Quadro Inteligente."
  if [ -n "$lista" ]; then
    msg+=$'\n\n'"O que mudou:"
    while IFS= read -r l; do [ -n "$l" ] && msg+=$'\n'"• $l"; done <<< "$lista"
  fi
  msg+=$'\n\n'"Deseja baixar e instalar agora? Suas aulas e a chave da API são preservadas."
  resposta="$(osascript \
    -e 'on run argv' \
    -e 'activate' \
    -e 'set botoes to {"Agora não", "Atualizar"}' \
    -e 'try' \
    -e 'set r to display dialog (item 1 of argv) with title "Quadro Inteligente" buttons botoes default button "Atualizar" with icon ((POSIX file (item 2 of argv)) as alias)' \
    -e 'on error number n' \
    -e 'if n is -128 then return "Agora não"' \
    -e 'set r to display dialog (item 1 of argv) with title "Quadro Inteligente" buttons botoes default button "Atualizar" with icon note' \
    -e 'end try' \
    -e 'return button returned of r' \
    -e 'end run' \
    "$msg" "$DEST/scripts/mac/QuadroInteligente.icns" 2>/dev/null)"
  [ "$resposta" = "Atualizar" ]
}

# Programa que o ícone executa: só chama scripts/mac/abrir.sh, que chega com as atualizações.
lancador() {
  cat <<EOF
#!/bin/bash
# Quadro Inteligente: verifica se há versão nova (e pergunta se deve baixar) e abre o sistema.
# A lógica fica em scripts/mac/abrir.sh, que é atualizado junto com o sistema.
DEST="$DEST"
if [ -f "\$DEST/scripts/mac/abrir.sh" ]; then
  exec /bin/bash "\$DEST/scripts/mac/abrir.sh"
fi
open -a Terminal "\$DEST/scripts/mac/iniciar.command"
EOF
}

# Põe no aplicativo do ícone o lançador desta versão (o antigo atualizava sem perguntar).
atualizar_icone() {
  local exe="$APP/Contents/MacOS/QuadroInteligente" novo
  [ -d "$APP/Contents/MacOS" ] || return 0
  novo="$(lancador)"
  [ "$(cat "$exe" 2>/dev/null)" = "$novo" ] && return 0
  # arquivo novo + renomear: o lançador antigo pode estar rodando neste momento
  printf '%s\n' "$novo" > "$exe.novo" && chmod +x "$exe.novo" && mv -f "$exe.novo" "$exe"
}

# Baixa a versão mais recente e copia por cima da instalação. 10 = atualizou, 0 = já estava em dia, 1 = falhou.
atualizar() {
  local remote top src before
  remote="$(remote_version)"
  if [ -n "$remote" ] && [ "$remote" = "$(cat "$VERSION_FILE" 2>/dev/null)" ] && [ -f "$DEST/package.json" ]; then
    say "Você já está na versão mais recente."
    return 0
  fi
  tmp="$(mktemp -d)" || return 1
  say "Baixando a versão mais recente..."
  if ! curl -fsSL --retry 2 --connect-timeout 10 \
      "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" -o "$tmp/qi.tar.gz"; then
    say "Não foi possível baixar a atualização (sem internet?)."
    return 1
  fi
  top="GoS-${BRANCH//\//-}"
  mkdir -p "$tmp/src"
  if ! tar -xzf "$tmp/qi.tar.gz" -C "$tmp/src" "$top/quadro-inteligente" 2>/dev/null; then
    say "O arquivo baixado não contém o Quadro Inteligente."
    return 1
  fi
  src="$tmp/src/$top/quadro-inteligente"
  mkdir -p "$DEST"
  before=""
  [ -f "$DEST/package-lock.json" ] && before="$(shasum "$DEST/package-lock.json" | cut -d' ' -f1)"
  # Copia por cima (preservando as datas, para não reinstalar dependências à toa)...
  cp -Rp "$src/." "$DEST/" || { say "Falha ao copiar os arquivos para $DEST."; return 1; }
  # ...e apaga arquivos que saíram do projeto, sem tocar no que é de cada computador:
  # dependências, versão compilada, chave da API (server/.env) e aulas salvas.
  find "$DEST" \( -name node_modules -o -name dist -o -path "$DEST/server/aulas-salvas" -o -path "$DEST/server/data" \) -prune \
    -o -type f ! -path "$DEST/server/.env" ! -path "$MARKER" ! -path "$VERSION_FILE" ! -path "$DEST/.compilado" ! -name '*.log' -print |
    while IFS= read -r f; do
      [ -e "$src/${f#"$DEST"/}" ] || rm -f "$f"
    done
  # Se as dependências mudaram, força o "npm install".
  if [ "$before" != "$(shasum "$DEST/package-lock.json" | cut -d' ' -f1)" ]; then touch "$DEST/package-lock.json"; fi
  chmod +x "$DEST/Quadro Inteligente.command" "$DEST/scripts/mac/"*.sh "$DEST/scripts/mac/"*.command 2>/dev/null
  echo "$BRANCH" > "$MARKER"
  # Sem o identificador (API fora do ar), grava o horário: a próxima verificação baixa de novo.
  echo "${remote:-baixado-em-$(date +%s)}" > "$VERSION_FILE"
  say "Versão atualizada em $DEST"
  return 10
}

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local maj min
  IFS=. read -r maj min _ <<< "$(node -v | tr -d v)"
  [ "$maj" -gt 22 ] || { [ "$maj" -eq 22 ] && [ "$min" -ge 13 ]; }
}

instalar() {
  echo ""
  say "Quadro Inteligente - instalação no Mac"
  say "-----------------------------------------"

  # 1. Node.js 22.13 ou mais novo
  export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
  if ! node_ok; then
    say "Instalando o Node.js 22 (o Mac vai pedir a sua senha)..."
    local pkg
    pkg="$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep -oE 'node-v22\.[0-9]+\.[0-9]+\.pkg' | head -n 1)"
    if [ -z "$pkg" ]; then say "Não encontrei o instalador do Node.js. Instale a versão LTS em https://nodejs.org e rode o comando de novo."; return 1; fi
    curl -fL --progress-bar "https://nodejs.org/dist/latest-v22.x/$pkg" -o "/tmp/$pkg" || { say "Falha ao baixar o Node.js."; return 1; }
    sudo installer -pkg "/tmp/$pkg" -target / < /dev/tty || { say "A instalação do Node.js não foi concluída."; return 1; }
    rm -f "/tmp/$pkg"
    hash -r
    node_ok || { say "O Node.js foi instalado, mas não foi encontrado. Feche o Terminal, abra de novo e rode o comando outra vez."; return 1; }
  fi
  say "Node.js $(node -v) ok"

  # 2. Código mais recente (reinstalar sempre baixa de novo)
  rm -f "$VERSION_FILE"
  atualizar
  [ $? -eq 1 ] && return 1

  # 3. Aplicativo com ícone + atalho na Mesa
  say "Criando o ícone \"Quadro Inteligente\"..."
  rm -rf "$APP"
  mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
  cp "$DEST/scripts/mac/QuadroInteligente.icns" "$APP/Contents/Resources/QuadroInteligente.icns"
  lancador > "$APP/Contents/MacOS/QuadroInteligente"
  chmod +x "$APP/Contents/MacOS/QuadroInteligente"
  cat > "$APP/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Quadro Inteligente</string>
  <key>CFBundleDisplayName</key><string>Quadro Inteligente</string>
  <key>CFBundleIdentifier</key><string>br.elementar.quadro-inteligente</string>
  <key>CFBundleExecutable</key><string>QuadroInteligente</string>
  <key>CFBundleIconFile</key><string>QuadroInteligente</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>3.0</string>
  <key>CFBundleVersion</key><string>3</string>
  <key>LSMinimumSystemVersion</key><string>10.13</string>
  <key>LSUIElement</key><true/>
</dict>
</plist>
EOF
  xattr -cr "$APP" 2>/dev/null
  touch "$APP"
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP" >/dev/null 2>&1
  if [ -d "$HOME/Desktop" ]; then
    rm -f "$HOME/Desktop/Quadro Inteligente"
    ln -s "$APP" "$HOME/Desktop/Quadro Inteligente"
  fi

  echo ""
  say "Pronto! Para abrir o sistema, clique duas vezes em \"Quadro Inteligente\" na Mesa"
  say "(ou procure \"Quadro Inteligente\" no Spotlight / Launchpad). Dica: arraste o ícone para a Dock."
  echo ""

  # 4. Primeira abertura aqui mesmo (prepara, inicia em segundo plano e abre o navegador)
  QI_SEM_ATUALIZAR=1 bash "$DEST/scripts/mac/iniciar.command" < /dev/tty
}

main "$@"; exit $?
