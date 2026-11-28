# Quadro Inteligente - inicia o sistema (Windows / PowerShell)
$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'Quadro Inteligente'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Fail($msg) {
  Write-Host ""
  Write-Host $msg -ForegroundColor Red
  Read-Host "Pressione Enter para fechar"
  exit 1
}

Write-Host ""
Write-Host "  Quadro Inteligente" -ForegroundColor Cyan
Write-Host "  -----------------------------------------"

# 1. Node.js 22.13 ou mais novo
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Start-Process "https://nodejs.org/pt"
  Fail "Node.js não encontrado. Instale a versão LTS (a página foi aberta) e execute de novo."
}
$v = (node -v).TrimStart('v').Split('.')
if ([int]$v[0] -lt 22 -or ([int]$v[0] -eq 22 -and [int]$v[1] -lt 13)) {
  Fail "Seu Node.js é $(node -v). Instale a versão 22.13 ou mais nova em https://nodejs.org"
}

# 2. Dependências (instala na primeira vez ou quando o projeto foi atualizado)
$lock = Get-Item "package-lock.json"
$installed = "node_modules\.package-lock.json"
if (-not (Test-Path $installed) -or $lock.LastWriteTime -gt (Get-Item $installed).LastWriteTime) {
  Write-Host "  Instalando dependências (só na primeira vez ou após atualizar)..." -ForegroundColor Yellow
  & npm.cmd install
  if ($LASTEXITCODE -ne 0) { Fail "Falha ao instalar as dependências." }
}

# 3. Chave da IA
if (-not (Test-Path "server\.env")) {
  Copy-Item ".env.example" "server\.env"
  Write-Host "  Arquivo server\.env criado: coloque sua ANTHROPIC_API_KEY nele e salve." -ForegroundColor Yellow
  Start-Process notepad.exe "server\.env" -Wait
}

# 4. Abre o navegador assim que o sistema responder
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', 'for ($i = 0; $i -lt 90; $i++) { try { Invoke-WebRequest "http://localhost:5173" -UseBasicParsing -TimeoutSec 1 | Out-Null; Start-Process "http://localhost:5173"; break } catch { Start-Sleep 1 } }'

Write-Host "  Iniciando em http://localhost:5173  (feche esta janela para encerrar)" -ForegroundColor Green
Write-Host ""
& npm.cmd run dev
Read-Host "O sistema foi encerrado. Pressione Enter para fechar"
