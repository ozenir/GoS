# Instala ou atualiza o servidor do Patrimônio. Pode ser rodado de novo quantas vezes for preciso: os dados são mantidos.
[CmdletBinding()]
param(
  [string]$PastaExtra = '',   # segunda pasta dos backups
  [switch]$SemInternet,       # pula o Tailscale: o servidor fica só neste PC
  [switch]$Silencioso,        # sem perguntas e sem abrir o navegador
  [string]$Dono = ''          # quem abriu o instalador: só essa pessoa e os administradores leem o atalho do painel
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$NodeVersao = 'v24.24.0'
$NodeSha = '48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'
$Tarefa = 'Servidor do Patrimonio'
$Raiz = Join-Path $env:ProgramData 'Patrimonio'
$Programa = Join-Path $Raiz 'programa'
$Dados = Join-Path $Raiz 'dados'
$Node = Join-Path $Programa 'node.exe'
$Origem = Split-Path $PSScriptRoot -Parent
$ServicoLocal = '*S-1-5-19'

function Write-Step([string]$Texto) { Write-Host ''; Write-Host "> $Texto" -ForegroundColor Cyan }
function Invoke-Checked([string]$Falha, [scriptblock]$Bloco) {
  & $Bloco
  if ($LASTEXITCODE -ne 0) { throw $Falha }
}
# Devolve o motivo quando a pasta não serve. Um disco que recusa a pasta não pode impedir a instalação.
function Set-BackupFolder([string]$Pasta) {
  try {
    if (-not [IO.Path]::IsPathRooted($Pasta)) { throw 'escreva o caminho completo, como D:\Pasta' }
    New-Item -ItemType Directory -Force $Pasta | Out-Null
    Invoke-Checked 'o Windows não deixou liberar esta pasta' { icacls $Pasta /grant "${ServicoLocal}:(OI)(CI)M" /Q | Out-Null }
    [IO.File]::WriteAllText((Join-Path $Dados 'segunda-pasta.txt'), $Pasta)
    Write-Host "Cópia dos backups em: $Pasta"
    return $null
  } catch { return $_.Exception.Message }
}
# A Central de Administração só existe na rede privada: "serve", nunca "funnel". Devolve o motivo quando não dá; o app continua no ar.
function Publish-Central([string]$Ts, [string]$Nome) {
  $arquivo = Join-Path $Dados 'endereco-central.txt'
  $porta = "${Nome}:8443"
  try {
    $antes = & $Ts serve status --json | Out-String | ConvertFrom-Json
    $uso = if ($antes.Web) { $antes.Web.PSObject.Properties | Where-Object { $_.Name -eq $porta } }
    if ($uso -and ($uso.Value.Handlers.'/'.Proxy -notmatch ':8789/?$')) { throw 'outro programa já usa a porta 8443 no Tailscale deste PC' }
    Invoke-Checked 'o Tailscale recusou o endereço privado' { & $Ts serve --bg --https=8443 8789 | Out-Host }
    $depois = & $Ts serve status --json | Out-String | ConvertFrom-Json
    $publica = if ($depois.AllowFunnel) { $depois.AllowFunnel.PSObject.Properties | Where-Object { $_.Name -eq $porta -and $_.Value } }
    if ($publica) { & $Ts serve --https=8443 off | Out-Host; throw 'a porta 8443 estava aberta para a internet, então foi fechada' }
    [IO.File]::WriteAllText($arquivo, "https://$porta")
    return $null
  } catch {
    if (Test-Path $arquivo) { Remove-Item $arquivo -Force }
    return $_.Exception.Message
  }
}
function Confirm-Choice([string]$Pergunta) {
  if ($Silencioso) { return $false }
  return (Read-Host "$Pergunta (S/N)") -match '^\s*s'
}

# ---------- Administrador ----------
$atual = [Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $Dono) { $Dono = $atual.User.Value }
$eu = New-Object Security.Principal.WindowsPrincipal($atual)
if (-not $eu.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host 'O Windows vai pedir permissão de administrador. Escolha Sim.'
  $lista = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"", '-Dono', $Dono)
  if ($PastaExtra) { $lista += @('-PastaExtra', "`"$PastaExtra`"") }
  if ($SemInternet) { $lista += '-SemInternet' }
  if ($Silencioso) { $lista += '-Silencioso' }
  $p = Start-Process powershell -Verb RunAs -ArgumentList $lista -PassThru -Wait
  exit $p.ExitCode
}

New-Item -ItemType Directory -Force $Raiz | Out-Null
$Registro = Join-Path $Raiz 'instalacao.log'
Start-Transcript -Path $Registro -Force | Out-Null

try {
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'O servidor precisa do Windows de 64 bits.' }

  # ---------- Programa ----------
  Write-Step 'Preparando os arquivos'
  if (Get-ScheduledTask -TaskName $Tarefa -ErrorAction SilentlyContinue) {
    Disable-ScheduledTask -TaskName $Tarefa | Out-Null
    Stop-ScheduledTask -TaskName $Tarefa
  }
  # Só o processo deste servidor, pelo caminho completo do executável.
  Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Node } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  # O motor da IA, se estiver aberto. O servidor abre outro na próxima pergunta.
  Get-Process -Name 'llama-server' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith("$Programa\ia\") } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  New-Item -ItemType Directory -Force $Programa, $Dados | Out-Null
  foreach ($d in 'src', 'web', 'central', 'node_modules') {
    $destino = Join-Path $Programa $d
    if (Test-Path $destino) { Remove-Item $destino -Recurse -Force }
    Copy-Item (Join-Path $Origem $d) $destino -Recurse
  }
  Copy-Item (Join-Path $Origem 'package.json') $Programa -Force

  if (-not ((Test-Path $Node) -and (Get-FileHash $Node -Algorithm SHA256).Hash -eq $NodeSha)) {
    Write-Step 'Baixando o motor do servidor (cerca de 90 MB, do site oficial do Node.js)'
    $baixado = "$Node.baixando"
    (New-Object Net.WebClient).DownloadFile("https://nodejs.org/dist/$NodeVersao/win-x64/node.exe", $baixado)
    if ((Get-FileHash $baixado -Algorithm SHA256).Hash -ne $NodeSha) { Remove-Item $baixado -Force; throw 'O arquivo baixado não confere com o original. Tente de novo.' }
    Move-Item $baixado $Node -Force
  }

  # ---------- Permissões ----------
  # O servidor roda como "Serviço Local", uma conta sem poderes: lê o programa e só grava na pasta de dados.
  Write-Step 'Protegendo as pastas'
  Invoke-Checked 'Não foi possível proteger a pasta do servidor.' { icacls $Raiz /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' "${ServicoLocal}:(OI)(CI)RX" /Q | Out-Null }
  Invoke-Checked 'Não foi possível proteger a pasta de dados.' { icacls $Dados /grant:r "${ServicoLocal}:(OI)(CI)M" /Q | Out-Null }

  if (-not $PastaExtra -and -not (Test-Path (Join-Path $Dados 'segunda-pasta.txt'))) {
    # Outro disco fixo, se houver: um defeito no principal não leva os backups junto.
    $sistema = $env:SystemDrive.TrimEnd(':')
    $disco = Get-Partition -DriveLetter $sistema -ErrorAction SilentlyContinue
    $outro = Get-Partition -ErrorAction SilentlyContinue | Where-Object { $disco -and $_.DriveLetter -and $_.DiskNumber -ne $disco.DiskNumber } | Where-Object {
      $v = Get-Volume -DriveLetter $_.DriveLetter -ErrorAction SilentlyContinue
      $v -and $v.DriveType -eq 'Fixed' -and $v.FileSystem -eq 'NTFS' -and $v.SizeRemaining -gt 5GB
    } | Select-Object -First 1
    if ($outro) { $PastaExtra = "$($outro.DriveLetter):\Backups do Patrimonio" }
  }
  while ($PastaExtra) {
    $motivo = Set-BackupFolder $PastaExtra
    if (-not $motivo) { break }
    Write-Host "Não foi possível usar ${PastaExtra}: $motivo" -ForegroundColor Yellow
    Write-Host 'Os backups continuam sendo feitos na pasta do servidor. A segunda cópia é uma proteção a mais.'
    if ($Silencioso) { break }
    Write-Host 'Se quiser a segunda cópia, cole o caminho de uma pasta dentro de outra que já existe no outro disco.'
    $PastaExtra = (Read-Host 'Pasta (ou só Enter para seguir sem ela)').Trim().Trim('"')
  }

  # ---------- Início automático ----------
  Write-Step 'Ligando o servidor junto com o Windows'
  $acao = New-ScheduledTaskAction -Execute $Node -Argument "--disable-warning=ExperimentalWarning `"$Programa\src\main.ts`" `"$Dados`"" -WorkingDirectory $Programa
  # Além de abrir com o PC, confere a cada 5 minutos: se tiver parado, abre de novo.
  $gatilhos = @((New-ScheduledTaskTrigger -AtStartup), (New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 5)))
  $ajustes = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -Priority 6
  $quem = New-ScheduledTaskPrincipal -UserId 'S-1-5-19' -LogonType ServiceAccount
  Register-ScheduledTask -TaskName $Tarefa -Action $acao -Trigger $gatilhos -Settings $ajustes -Principal $quem -Description 'Sincroniza e guarda os dados do app Patrimônio.' -Force | Out-Null
  Start-ScheduledTask -TaskName $Tarefa

  $vivo = $false
  foreach ($i in 1..30) {
    try { $vivo = (Invoke-RestMethod 'http://127.0.0.1:8787/v1/saude' -TimeoutSec 3).app -eq 'patrimonio' } catch { $vivo = $false }
    if ($vivo) { break }
    Start-Sleep -Seconds 1
  }
  if (-not $vivo) { throw "O servidor não abriu. Veja o arquivo $Dados\servidor.log." }
  Write-Host 'Servidor no ar.' -ForegroundColor Green

  # ---------- Energia ----------
  $espera = (powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE | Select-String '0x[0-9a-f]{8}' | Select-Object -Last 2 | Select-Object -First 1) -replace '.*(0x[0-9a-fA-F]{8}).*', '$1'
  if ($espera -and [Convert]::ToInt64($espera, 16) -ne 0) {
    Write-Step 'Suspensão do PC'
    Write-Host 'Este PC dorme sozinho depois de um tempo, e o servidor dorme junto.'
    if (Confirm-Choice 'Deixar o PC sempre acordado quando estiver na tomada?') {
      powercfg /change standby-timeout-ac 0
      powercfg /change hibernate-timeout-ac 0
    }
  }

  # ---------- Endereço na internet ----------
  if (-not $SemInternet) {
    $ts = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
    if (-not (Test-Path $ts)) {
      Write-Step 'Instalando o Tailscale, que cria o endereço seguro'
      if (Get-Command winget -ErrorAction SilentlyContinue) { winget install --id Tailscale.Tailscale --exact --silent --accept-package-agreements --accept-source-agreements | Out-Host }
      if (-not (Test-Path $ts)) { throw 'O Tailscale não foi instalado. Baixe em https://tailscale.com/download/windows, instale e rode este instalador de novo.' }
      Start-Sleep -Seconds 5
    }
    Write-Step 'Entrando no Tailscale'
    $estado = (& $ts status --json | Out-String | ConvertFrom-Json).BackendState
    if ($estado -ne 'Running') {
      Write-Host 'Vai abrir uma página no navegador. Entre com Google, Microsoft ou Apple e autorize este PC.'
      Invoke-Checked 'A entrada no Tailscale não foi concluída. Rode o instalador de novo.' { & $ts up --unattended | Out-Host }
    } else {
      Invoke-Checked 'Não foi possível manter o Tailscale ligado sem usuário conectado.' { & $ts set --unattended=true | Out-Host }
    }
    Write-Step 'Publicando o endereço'
    Write-Host 'Se aparecer um link, abra, autorize o Funnel e volte aqui.'
    Invoke-Checked 'O endereço não foi publicado. Autorize o Funnel no link acima e rode o instalador de novo.' { & $ts funnel --bg 8787 | Out-Host }
    $nome = (& $ts status --json | Out-String | ConvertFrom-Json).Self.DNSName.TrimEnd('.')
    if (-not $nome) { throw 'O Tailscale não informou o endereço deste PC.' }
    [IO.File]::WriteAllText((Join-Path $Dados 'endereco.txt'), "https://$nome")
    Write-Host "Endereço do servidor: $nome" -ForegroundColor Green
    Write-Step 'Central de Administração, só na sua rede privada'
    $motivo = Publish-Central $ts $nome
    if ($motivo) { Write-Host "Sem endereço privado: $motivo. A Central abre só neste PC, pelo painel." -ForegroundColor Yellow }
    else { Write-Host "Central: https://${nome}:8443/admin (só em aparelhos com o seu Tailscale ligado)" -ForegroundColor Green }
  }

  # ---------- Atalho ----------
  $atalho = Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Painel do Patrimonio.url'
  # Cada instalação troca a chave do painel: um atalho copiado ou visto por alguém deixa de abrir. O servidor lê o arquivo a cada pedido.
  $sorteio = New-Object byte[] 24
  $gerador = [Security.Cryptography.RandomNumberGenerator]::Create()
  $gerador.GetBytes($sorteio)
  $gerador.Dispose()
  $chave = [Convert]::ToBase64String($sorteio).Replace('+', '-').Replace('/', '_')
  $painel = "http://localhost:8788/#$chave"
  # O atalho leva a chave do painel: a permissão vem antes do conteúdo.
  [IO.File]::WriteAllText($atalho, '')
  Invoke-Checked 'Não foi possível proteger o atalho do painel.' { icacls $atalho /inheritance:r /grant:r '*S-1-5-18:F' '*S-1-5-32-544:F' "*${Dono}:RX" /Q | Out-Null }
  [IO.File]::WriteAllText((Join-Path $Dados 'painel.txt'), "$chave`n")
  [IO.File]::WriteAllText($atalho, "[InternetShortcut]`r`nURL=$painel`r`n")

  Write-Step 'Pronto'
  Write-Host 'O painel fica no atalho "Painel do Patrimonio", na área de trabalho.'
  Write-Host 'Abra o painel, gere o convite da sua conta e guarde a chave de recuperação fora deste PC.'
  Write-Host 'Para usar a Central de Administração, crie nele o primeiro Super Admin.'
  if (-not $Silencioso) { Start-Process $painel; Read-Host 'Aperte Enter para fechar' | Out-Null }
  $saida = 0
} catch {
  Write-Host ''
  Write-Host "Não deu certo: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Detalhes em $Registro"
  # A tarefa já existente volta a funcionar mesmo se a atualização falhar no meio.
  if (Get-ScheduledTask -TaskName $Tarefa -ErrorAction SilentlyContinue) { Enable-ScheduledTask -TaskName $Tarefa | Out-Null; Start-ScheduledTask -TaskName $Tarefa }
  if (-not $Silencioso) { Read-Host 'Aperte Enter para fechar' | Out-Null }
  $saida = 1
}
Stop-Transcript | Out-Null
exit $saida
