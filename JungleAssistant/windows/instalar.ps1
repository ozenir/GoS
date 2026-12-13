# Instalador do Assistente de Jungle (Windows 10/11).
# Uso (PowerShell):
#   irm https://raw.githubusercontent.com/ozenir/GoS/claude/admiring-hopper-d00qjw/JungleAssistant/windows/instalar.ps1 | iex
#
# O que faz:
#   1. Instala o Python 3.12 (via winget, so para o seu usuario) se nao houver Python 3.10+.
#   2. Baixa o assistente para %LOCALAPPDATA%\AssistenteJungle.
#   3. Cria um ambiente Python isolado (.venv) e instala as bibliotecas.
#   4. Baixa o modelo de voz em portugues (Vosk, ~30 MB).
#   5. Cria os atalhos "Assistente Jungle" e "Calibrar Minimapa" na Area de Trabalho.
#      O atalho sempre verifica se ha versao nova e pergunta antes de atualizar.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Repo    = "ozenir/GoS"
$Branch  = "claude/admiring-hopper-d00qjw"
$SubDir  = "JungleAssistant"
$Dest    = Join-Path $env:LOCALAPPDATA "AssistenteJungle"
$VoskUrl = "https://alphacephei.com/vosk/models/vosk-model-small-pt-0.3.zip"

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

function Find-Python {
    $candidates = @(@("py", "-3"), @("python"), @("python3"))
    foreach ($c in $candidates) {
        $exe = $c[0]
        $pre = @($c | Select-Object -Skip 1)
        try {
            $ver = & $exe @pre -c "import sys; print('%d.%d' % sys.version_info[:2])" 2>$null
            if ($LASTEXITCODE -eq 0 -and $ver) {
                $maj, $min = "$ver".Trim().Split(".")
                if ([int]$maj -eq 3 -and [int]$min -ge 10) {
                    $path = & $exe @pre -c "import sys; print(sys.executable)"
                    return "$path".Trim()
                }
            }
        } catch { }
    }
    $local = Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe" -ErrorAction SilentlyContinue |
             Sort-Object FullName -Descending | Select-Object -First 1
    if ($local) { return $local.FullName }
    return $null
}

Write-Host "Instalador do Assistente de Jungle" -ForegroundColor Green

Step "Procurando o Python 3.10 ou mais novo"
$Python = Find-Python
if (-not $Python) {
    Write-Host "Python nao encontrado. Instalando o Python 3.12 pelo winget (so para o seu usuario)..."
    winget install -e --id Python.Python.3.12 --scope user --accept-package-agreements --accept-source-agreements
    $Python = Find-Python
    if (-not $Python) { throw "Nao consegui instalar o Python. Instale em python.org e rode o instalador de novo." }
}
Write-Host "Python: $Python"

Step "Baixando o assistente"
$tmp = Join-Path $env:TEMP ("jg_" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmp | Out-Null
$zip = Join-Path $tmp "repo.zip"
Invoke-WebRequest -UseBasicParsing "https://codeload.github.com/$Repo/zip/refs/heads/$Branch" -OutFile $zip
Expand-Archive $zip -DestinationPath $tmp -Force
$src = Get-ChildItem $tmp -Directory | ForEach-Object { Join-Path $_.FullName $SubDir } | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $src) { throw "Pasta $SubDir nao encontrada no download." }
New-Item -ItemType Directory -Path $Dest -Force | Out-Null
Get-ChildItem $src | ForEach-Object {
    $target = Join-Path $Dest $_.Name
    if ($_.Name -in @("config.json", "models", "cache", ".venv") -and (Test-Path $target)) { return }
    Copy-Item $_.FullName $target -Recurse -Force
}
Remove-Item $tmp -Recurse -Force
Write-Host "Instalado em $Dest"

Step "Criando ambiente Python e instalando bibliotecas (pode levar alguns minutos)"
$venvPy = Join-Path $Dest ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPy)) { & $Python -m venv (Join-Path $Dest ".venv") }
& $venvPy -m pip install --upgrade pip -q
& $venvPy -m pip install -r (Join-Path $Dest "requirements.txt") -q
if ($LASTEXITCODE -ne 0) { throw "Falha ao instalar as bibliotecas." }

Step "Modelo de voz em portugues"
$models = Join-Path $Dest "models"
if (-not (Test-Path (Join-Path $models "vosk-model-small-pt-0.3"))) {
    New-Item -ItemType Directory -Path $models -Force | Out-Null
    $vzip = Join-Path $models "vosk-pt.zip"
    Invoke-WebRequest -UseBasicParsing $VoskUrl -OutFile $vzip
    Expand-Archive $vzip -DestinationPath $models -Force
    Remove-Item $vzip
} else {
    Write-Host "Ja instalado."
}

Step "Criando atalhos na Area de Trabalho"
$desktop = [Environment]::GetFolderPath("Desktop")
$shell = New-Object -ComObject WScript.Shell
$icon = Join-Path $Dest "assets\icone.ico"

$venvPyw = Join-Path $Dest ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $venvPyw)) { $venvPyw = $venvPy }
$lnk = $shell.CreateShortcut((Join-Path $desktop "Assistente Jungle.lnk"))
$lnk.TargetPath = $venvPyw
$lnk.Arguments = "`"$(Join-Path $Dest 'launcher.py')`""
$lnk.WorkingDirectory = $Dest
$lnk.IconLocation = $icon
$lnk.Description = "Assistente de voz para jungle (verifica atualizacoes ao abrir)"
$lnk.Save()

$cal = $shell.CreateShortcut((Join-Path $desktop "Calibrar Minimapa.lnk"))
$cal.TargetPath = $venvPy
$cal.Arguments = "-m jgassist.vision.calibrate"
$cal.WorkingDirectory = $Dest
$cal.IconLocation = $icon
$cal.Description = "Marca onde fica o minimapa na sua tela"
$cal.Save()

Write-Host "`nPronto!" -ForegroundColor Green
Write-Host "1. Deixe o LoL em modo de tela 'Sem bordas' (Configuracoes > Video)."
Write-Host "2. Entre numa partida (pode ser a ferramenta de pratica) e calibre o minimapa (aba Minimapa da janela)."
Write-Host "3. Abra 'Assistente Jungle': a janela permite ligar/pausar, escolher os avisos, a voz e calibrar."
Write-Host "   Segure Caps Lock para falar. Tudo tambem funciona por voz (ex.: 'desligar feiticos', 'calibrar minimapa')."
Write-Host "Para ele falar em portugues: Configuracoes do Windows > Hora e idioma > Fala > Adicionar vozes > Portugues (Brasil)."
