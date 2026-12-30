# Instala a IA do Patrick neste PC: o motor (llama.cpp) e um modelo aberto. Depois de baixados, nada mais sai para a internet.
# O servidor do Patrimônio precisa estar instalado. Pode ser rodado de novo: o que já foi baixado e confere é aproveitado.
[CmdletBinding()]
param(
  [ValidateSet('auto', 'cuda', 'vulkan', 'cpu')][string]$Motor = 'auto',
  [ValidateSet('auto', 'grande', 'medio', 'teste')][string]$Modelo = 'auto',
  [string]$Pasta = '',        # onde guardar o modelo; sem ela, o disco fixo com mais espaço em que dê para gravar
  [switch]$Remover,
  [switch]$SoConferir,        # diz qual placa encontrou e o que instalaria, sem mudar nada
  [switch]$Silencioso
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Versao = 'b13368'
$Site = "https://github.com/ggml-org/llama.cpp/releases/download/$Versao"
$Motores = @{
  cuda   = @(@{ f = "llama-$Versao-bin-win-cuda-12.4-x64.zip"; sha = '3295675782a69300436556f588fc56c3bd09200c6c9a259aca1114c0bcd56654' },
             @{ f = 'cudart-llama-bin-win-cuda-12.4-x64.zip'; sha = '8c79a9b226de4b3cacfd1f83d24f962d0773be79f1e7b75c6af4ded7e32ae1d6' })
  vulkan = @(@{ f = "llama-$Versao-bin-win-vulkan-x64.zip"; sha = '77549767d85ad0fa04d8c5823394baad7b24ee032e2f444b065c65d51e125a07' })
  cpu    = @(@{ f = "llama-$Versao-bin-win-cpu-x64.zip"; sha = '6ddc1b22f4d41c191097cb1474e6ccc64d76f006c2b178cb04c61e64cddc103f' })
}
# Do catálogo oficial do Docker. O código de cada arquivo é o próprio SHA-256.
$Modelos = @{
  grande = @{ nome = 'Qwen 3.5 9B'; f = 'Qwen3.5-9B-Q4_K_M.gguf'; repo = 'ai/qwen3.5'; sha = '03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8'; gb = 5.7 }
  medio  = @{ nome = 'Qwen 3.5 4B'; f = 'Qwen3.5-4B-Q4_K_M.gguf'; repo = 'ai/qwen3.5'; sha = '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4'; gb = 2.7 }
  teste  = @{ nome = 'Qwen 3.5 0.8B'; f = 'Qwen3.5-0.8B-Q4_K_M.gguf'; repo = 'ai/qwen3.5'; sha = 'bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517'; gb = 0.5 }
}
$Raiz = Join-Path $env:ProgramData 'Patrimonio'
$Programa = Join-Path $Raiz 'programa'
$Dados = Join-Path $Raiz 'dados'
$Ia = Join-Path $Programa 'ia'
$PastaMotor = Join-Path $Ia 'motor'
$Config = Join-Path $Ia 'ia.json'
$ServicoLocal = '*S-1-5-19'

function Write-Step([string]$Texto) { Write-Host ''; Write-Host "> $Texto" -ForegroundColor Cyan }
function Invoke-Checked([string]$Falha, [scriptblock]$Bloco) { & $Bloco; if ($LASTEXITCODE -ne 0) { throw $Falha } }
function Test-Sha([string]$Arquivo, [string]$Sha) { (Test-Path $Arquivo) -and (Get-FileHash $Arquivo -Algorithm SHA256).Hash -eq $Sha }
# Continua de onde parou se a internet cair. O arquivo só ganha o nome final depois de conferido.
function Get-Verified([string]$Url, [string]$Destino, [string]$Sha, [string[]]$Extra = @()) {
  if (Test-Sha $Destino $Sha) { return }
  $parcial = "$Destino.baixando"
  & curl.exe --location --fail --show-error --progress-bar --retry 5 --retry-delay 3 --continue-at - @Extra --output $parcial $Url
  # 33 e 22: o arquivo parcial já estava completo, ou não serve para continuar.
  if ($LASTEXITCODE -ne 0 -and -not (Test-Sha $parcial $Sha)) {
    if ($LASTEXITCODE -in 22, 33 -and (Test-Path $parcial)) { Remove-Item $parcial -Force }
    throw 'O download não terminou. Rode de novo: ele continua de onde parou.'
  }
  if (-not (Test-Sha $parcial $Sha)) { Remove-Item $parcial -Force; throw 'O arquivo baixado não confere com o original. Tente de novo.' }
  Move-Item $parcial $Destino -Force
}
function Stop-Engine {
  Get-Process -Name 'llama-server' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith("$Ia\") } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
}
function Send-Panel([string]$Caminho, $Corpo) {
  $chave = ([IO.File]::ReadAllText((Join-Path $Dados 'painel.txt'))).Trim()
  try { return Invoke-RestMethod "http://localhost:8788$Caminho" -Method Post -ContentType 'application/json' -Headers @{ 'x-painel' = $chave } -Body (ConvertTo-Json $Corpo) -TimeoutSec 200 }
  catch {
    $r = $_.Exception.Response
    if (-not $r) { throw 'O servidor do Patrimônio não respondeu.' }
    $m = (New-Object IO.StreamReader($r.GetResponseStream(), [Text.Encoding]::UTF8)).ReadToEnd()
    throw ($m | ConvertFrom-Json).mensagem
  }
}
# A placa de vídeo com mais memória. O nvidia-smi é a melhor fonte; sem ele, vale o que o driver anotou no registro do Windows.
function Get-Card {
  $cmd = Get-Command nvidia-smi -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  $smi = if ($cmd) { $cmd.Source } else { Join-Path $env:SystemRoot 'System32\nvidia-smi.exe' }
  $placas = @()
  if (Test-Path $smi) {
    # Lido até o fim: cortar a saída com "Select-Object -First" fecha o programa antes da hora, e o código de saída se perde.
    $linhas = @(& $smi --query-gpu=name,memory.total,driver_version --format=csv,noheader,nounits)
    if ($LASTEXITCODE -eq 0) {
      $placas = @($linhas | Where-Object { $_ -match '^(.+?),\s*(\d+),\s*(\d+)\.(\d+)' } | ForEach-Object { @{ nome = $Matches[1]; mb = [int]$Matches[2]; driver = [version]"$($Matches[3]).$($Matches[4])" } })
    }
  }
  if (-not $placas) {
    # Só as placas presentes: o registro também guarda as que já saíram do PC.
    $presentes = @(Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name })
    $placas = @(Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\0*' -ErrorAction SilentlyContinue | Where-Object { $_.DriverDesc -in $presentes } | ForEach-Object {
      $b = $_.'HardwareInformation.qwMemorySize'
      if ($b -is [byte[]]) { $b = if ($b.Length -ge 8) { [BitConverter]::ToInt64($b, 0) } else { 0 } }
      @{ nome = $_.DriverDesc; mb = [int]([long]$b / 1MB); driver = $null }
    })
  }
  $placas | Sort-Object { $_.mb } -Descending | Select-Object -First 1
}
# O que instalar nesta placa. Sem o número do driver, só o Vulkan, que serve para qualquer marca.
function Get-Choice {
  $placa = Get-Card
  if ($placa) { Write-Host "$($placa.nome), $([math]::Round($placa.mb / 1024)) GB$(if ($placa.driver) { ", driver $($placa.driver)" })" }
  $motores = if ($Motor -ne 'auto') { @($Motor) } elseif ($placa -and $placa.driver -ge [version]'551.61') { @('cuda', 'vulkan') } else { @('vulkan') }
  $qual = $Modelo
  if ($qual -eq 'auto') {
    if (-not $placa) { throw 'O Windows não mostra nenhuma placa de vídeo com driver instalado. Sem ela, as respostas demorariam demais.' }
    $qual = if ($placa.mb -ge 7600) { 'grande' } elseif ($placa.mb -ge 5600) { 'medio' } else { throw "A placa $($placa.nome) tem pouca memória própria. São precisos pelo menos 6 GB." }
  }
  @{ motores = $motores; modelo = $qual }
}
# Falta espaço em disco para o modelo nesta pasta? O motor fica sempre no disco do Windows. Devolve o motivo, ou nada.
function Test-Space([string]$Onde, $Modelo) {
  $raiz = [IO.Path]::GetPathRoot($Onde)
  $gb = if (Test-Path (Join-Path $Onde $Modelo.f)) { 0 } else { $Modelo.gb + 1 }
  if ($raiz -eq "$env:SystemDrive\" -and -not (Test-Path $Config)) { $gb += 3 }
  if ((New-Object IO.DriveInfo $raiz).AvailableFreeSpace / 1GB -lt $gb) { return "são precisos $([math]::Ceiling($gb)) GB livres em $raiz" }
}
# Cria e protege a pasta do modelo, e grava nela de verdade: há discos em que nem administradores podem criar pastas. Devolve o motivo, ou nada.
function Set-ModelFolder([string]$Onde) {
  $nova = -not (Test-Path $Onde)
  try {
    # Uma pasta com outras coisas não muda de dono: as permissões abaixo valem só para a pasta da IA.
    if (-not $nova -and (Get-ChildItem $Onde -Force | Where-Object { $_.Name -notlike 'Qwen3.5-*' })) { return 'a pasta já tem outros arquivos' }
    New-Item -ItemType Directory -Force $Onde | Out-Null
    # O modelo é lido pelo servidor, mas só administradores mudam o arquivo.
    Invoke-Checked 'não foi possível proteger a pasta' { icacls $Onde /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' "${ServicoLocal}:(OI)(CI)RX" /Q | Out-Null }
    $prova = Join-Path $Onde 'Qwen3.5-prova.tmp'
    [IO.File]::WriteAllText($prova, 'ok')
    Remove-Item $prova -Force
  } catch {
    $e = $_.Exception
    while ($e.InnerException -and $e -isnot [UnauthorizedAccessException]) { $e = $e.InnerException }
    if ($nova -and (Test-Path $Onde) -and -not (Get-ChildItem $Onde -Force)) { Remove-Item $Onde -Force -ErrorAction SilentlyContinue }
    if ($e -is [UnauthorizedAccessException]) { return 'as permissões deste disco ou pasta não deixam nem um administrador gravar' }
    return $e.Message
  }
}
function Remove-Model {
  if (-not (Test-Path $Config)) { return }
  $m = ([IO.File]::ReadAllText($Config) | ConvertFrom-Json).modelo
  # Só o arquivo que este instalador baixou, e a pasta se ficar vazia.
  if ($m -and ($Modelos.Values | Where-Object { $_.f -eq (Split-Path $m -Leaf) }) -and (Test-Path $m)) {
    Remove-Item $m -Force
    $p = Split-Path $m -Parent
    if (-not (Get-ChildItem $p -Force)) { Remove-Item $p -Force }
  }
}

if ($SoConferir) {
  try { $e = Get-Choice; Write-Host "Instalaria o modelo $($Modelos[$e.modelo].nome) com $($e.motores -join ' ou ')."; exit 0 }
  catch { Write-Host "Não deu certo: $($_.Exception.Message)"; exit 1 }
}
$eu = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $eu.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host 'O Windows vai pedir permissão de administrador. Escolha Sim.'
  $lista = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"", '-Motor', $Motor, '-Modelo', $Modelo)
  if ($Pasta) { $lista += @('-Pasta', "`"$Pasta`"") }
  if ($Remover) { $lista += '-Remover' }
  if ($Silencioso) { $lista += '-Silencioso' }
  $p = Start-Process powershell -Verb RunAs -ArgumentList $lista -PassThru -Wait
  exit $p.ExitCode
}

$saida = 0
try {
  if (-not (Test-Path (Join-Path $Programa 'src\brain.ts'))) { throw 'Instale antes o servidor do Patrimônio desta versão, com o "instalar.bat".' }
  if ($Remover) {
    Stop-Engine
    Remove-Model
    if (Test-Path $Ia) { Remove-Item $Ia -Recurse -Force }
    Write-Host 'A IA foi removida. O Patrick continua respondendo com o que já sabe.' -ForegroundColor Green
  } else {
    # ---------- Placa de vídeo ----------
    Write-Step 'Conferindo a placa de vídeo'
    $escolha = Get-Choice
    $m = $Modelos[$escolha.modelo]

    # ---------- Modelo ----------
    $lugares = if ($Pasta) { @($Pasta) } else {
      $antes = if (Test-Path $Config) { ([IO.File]::ReadAllText($Config) | ConvertFrom-Json).modelo }
      if ($antes -and (Test-Path $antes)) { Split-Path $antes -Parent }
      Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and $_.FileSystem -eq 'NTFS' } | Sort-Object SizeRemaining -Descending | ForEach-Object { "$($_.DriveLetter):\IA do Patrimonio" }
    }
    $Pasta = ''
    foreach ($l in $lugares) {
      if (-not [IO.Path]::IsPathRooted($l)) { throw 'Escreva o caminho completo da pasta, como D:\Pasta.' }
      $motivo = Test-Space $l $m
      if (-not $motivo) { $motivo = Set-ModelFolder $l }
      if (-not $motivo) { $Pasta = $l; break }
      Write-Host "Não foi possível usar ${l}: $motivo." -ForegroundColor Yellow
    }
    if (-not $Pasta) { throw 'nenhum disco serviu para guardar o modelo. Veja os motivos acima, libere espaço e rode de novo.' }
    $alvo = Join-Path $Pasta $m.f
    New-Item -ItemType Directory -Force $PastaMotor | Out-Null
    Write-Step "Baixando o modelo $($m.nome) ($($m.gb) GB) para $Pasta"
    if (-not (Test-Sha $alvo $m.sha)) {
      $ficha = (Invoke-RestMethod "https://auth.docker.io/token?service=registry.docker.io&scope=repository:$($m.repo):pull").token
      Get-Verified "https://registry-1.docker.io/v2/$($m.repo)/blobs/sha256:$($m.sha)" $alvo $m.sha @('--header', "Authorization: Bearer $ficha")
    }

    # ---------- Motor ----------
    $deu = $false
    $motivo = ''
    foreach ($tipo in $escolha.motores) {
      Write-Step "Instalando o motor ($tipo)"
      try {
        if (Test-Path $Config) { Remove-Item $Config -Force }
        Stop-Engine
        Remove-Item $PastaMotor -Recurse -Force
        New-Item -ItemType Directory $PastaMotor | Out-Null
        foreach ($z in $Motores[$tipo]) {
          $zip = Join-Path $Ia $z.f
          Get-Verified "$Site/$($z.f)" $zip $z.sha
          Expand-Archive $zip $PastaMotor -Force
          Remove-Item $zip -Force
        }
        $exe = Get-ChildItem $PastaMotor -Recurse -Filter 'llama-server.exe' | Select-Object -First 1
        if (-not $exe) { throw 'o pacote do motor veio incompleto' }
        [IO.File]::WriteAllText($Config, (@{ motor = $exe.FullName; modelo = $alvo; nome = $m.nome; tipo = $tipo } | ConvertTo-Json))
        Write-Step 'Testando com o servidor'
        $r = Send-Panel '/ia' @{ ligada = $true }
        Write-Host "Respondeu em $($r.segundos) segundos." -ForegroundColor Green
        $deu = $true
        break
      } catch { $motivo = $_.Exception.Message; Write-Host "Não funcionou com ${tipo}: $motivo" -ForegroundColor Yellow }
    }
    if (-not $deu) {
      if (Test-Path $Config) { Remove-Item $Config -Force }
      Stop-Engine
      throw "a IA não abriu ($motivo). O Patrick continua respondendo com o que já sabe"
    }
    Write-Step 'Pronto'
    Write-Host 'O Patrick já conversa pelo app. Para desligar a IA, use o painel do servidor.'
  }
} catch {
  Write-Host ''
  Write-Host "Não deu certo: $($_.Exception.Message)" -ForegroundColor Red
  $saida = 1
}
if (-not $Silencioso) { Read-Host 'Aperte Enter para fechar' | Out-Null }
exit $saida
