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
# Com --atualizar, só baixa a versão mais recente (usado pelo ícone a cada abertura).

set -u
tmp=""
REPO="ozenir/GoS"
DEFAULT_BRANCH="claude/admiring-franklin-3al4ux"
DEST="${QI_DIR:-$HOME/QuadroInteligente}"
MARKER="$DEST/.atualizacao-automatica"
APP="$HOME/Applications/Quadro Inteligente.app"
MODE="${1:-instalar}"

BRANCH="${QI_BRANCH:-}"
if [ -z "$BRANCH" ] && [ -f "$MARKER" ]; then BRANCH="$(head -n 1 "$MARKER" | tr -d '[:space:]')"; fi
BRANCH="${BRANCH:-$DEFAULT_BRANCH}"

say() { printf '  %s\n' "$*"; }
fail() {
  printf '\n  %s\n\n' "$*" >&2
  if [ "$MODE" = "--atualizar" ]; then exit 0; fi # sem internet: segue com a versão instalada
  exit 1
}

# --- 1. Baixa a versão mais recente e copia por cima da instalação -----------------
atualizar() {
  tmp="$(mktemp -d)" || fail "Não foi possível criar uma pasta temporária."
  trap 'rm -rf "$tmp"' EXIT
  say "Baixando a versão mais recente ($BRANCH)..."
  if ! curl -fsSL --retry 2 --connect-timeout 10 \
      "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" -o "$tmp/qi.tar.gz"; then
    fail "Não foi possível baixar a atualização (sem internet?). Usando a versão já instalada."
  fi
  local top="GoS-${BRANCH//\//-}"
  mkdir -p "$tmp/src"
  if ! tar -xzf "$tmp/qi.tar.gz" -C "$tmp/src" "$top/quadro-inteligente" 2>/dev/null; then
    fail "O arquivo baixado não contém o Quadro Inteligente."
  fi
  local src="$tmp/src/$top/quadro-inteligente"
  mkdir -p "$DEST"
  local before=""
  [ -f "$DEST/package-lock.json" ] && before="$(shasum "$DEST/package-lock.json" | cut -d' ' -f1)"
  # Copia por cima (preservando as datas, para não reinstalar dependências à toa)...
  cp -Rp "$src/." "$DEST/" || fail "Falha ao copiar os arquivos para $DEST."
  # ...e apaga arquivos que saíram do projeto, sem tocar no que é de cada computador:
  # dependências, chave da API (server/.env) e aulas salvas.
  find "$DEST" \( -name node_modules -o -name dist -o -path "$DEST/server/aulas-salvas" -o -path "$DEST/server/data" \) -prune \
    -o -type f ! -path "$DEST/server/.env" ! -path "$MARKER" ! -name '*.log' -print |
    while IFS= read -r f; do
      [ -e "$src/${f#"$DEST"/}" ] || rm -f "$f"
    done
  # Se as dependências mudaram, força o "npm install" na próxima abertura.
  if [ "$before" != "$(shasum "$DEST/package-lock.json" | cut -d' ' -f1)" ]; then touch "$DEST/package-lock.json"; fi
  chmod +x "$DEST/Quadro Inteligente.command" "$DEST/scripts/mac/"*.sh 2>/dev/null
  echo "$BRANCH" > "$MARKER"
  say "Versão atualizada em $DEST"
}

if [ "$MODE" = "--atualizar" ]; then
  atualizar
  exit 0
fi

echo ""
say "Quadro Inteligente - instalação no Mac"
say "-----------------------------------------"

# --- 2. Node.js 22.13 ou mais novo --------------------------------------------------
node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local maj min
  IFS=. read -r maj min _ <<< "$(node -v | tr -d v)"
  [ "$maj" -gt 22 ] || { [ "$maj" -eq 22 ] && [ "$min" -ge 13 ]; }
}
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! node_ok; then
  say "Instalando o Node.js 22 (o Mac vai pedir a sua senha)..."
  pkg="$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep -oE 'node-v22\.[0-9]+\.[0-9]+\.pkg' | head -n 1)"
  [ -n "$pkg" ] || fail "Não consegui encontrar o instalador do Node.js. Instale a versão LTS em https://nodejs.org e rode o comando de novo."
  curl -fL --progress-bar "https://nodejs.org/dist/latest-v22.x/$pkg" -o "/tmp/$pkg" || fail "Falha ao baixar o Node.js."
  sudo installer -pkg "/tmp/$pkg" -target / < /dev/tty || fail "A instalação do Node.js não foi concluída."
  rm -f "/tmp/$pkg"
  hash -r
  node_ok || fail "O Node.js foi instalado, mas não foi encontrado. Feche o Terminal, abra de novo e rode o comando outra vez."
fi
say "Node.js $(node -v) ok"

# --- 3. Código mais recente -----------------------------------------------------------
atualizar

# --- 4. Aplicativo com ícone + atalho na Mesa ----------------------------------------
say "Criando o ícone \"Quadro Inteligente\"..."
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$DEST/scripts/mac/QuadroInteligente.icns" "$APP/Contents/Resources/QuadroInteligente.icns"
cat > "$APP/Contents/MacOS/QuadroInteligente" <<EOF
#!/bin/bash
# Abre o Terminal, atualiza para a versão mais recente e inicia o Quadro Inteligente.
open -a Terminal "$DEST/Quadro Inteligente.command"
EOF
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
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>10.13</string>
  <key>LSUIElement</key><true/>
</dict>
</plist>
EOF
xattr -cr "$APP" 2>/dev/null
touch "$APP"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP" >/dev/null 2>&1
# Atalho na Mesa (Desktop)
if [ -d "$HOME/Desktop" ]; then
  rm -f "$HOME/Desktop/Quadro Inteligente"
  ln -s "$APP" "$HOME/Desktop/Quadro Inteligente"
fi

echo ""
say "Pronto! Para abrir o sistema, clique duas vezes em \"Quadro Inteligente\" na Mesa"
say "(ou procure \"Quadro Inteligente\" no Spotlight / Launchpad)."
say "Cada abertura baixa a versão mais recente antes de iniciar."
say "Dica: arraste o ícone para a Dock para tê-lo sempre à mão."
echo ""
say "Abrindo agora..."
open -a Terminal "$DEST/Quadro Inteligente.command"
