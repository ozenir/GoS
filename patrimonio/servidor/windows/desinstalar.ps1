# Remove o servidor. Os dados e os backups ficam, a menos que a pessoa apague a pasta.
param([switch]$Silencioso)
$ErrorActionPreference = 'Stop'
$Tarefa = 'Servidor do Patrimonio'
$Raiz = Join-Path $env:ProgramData 'Patrimonio'
$Programa = Join-Path $Raiz 'programa'
$Node = Join-Path $Programa 'node.exe'

$eu = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $eu.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $lista = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"")
  if ($Silencioso) { $lista += '-Silencioso' }
  $p = Start-Process powershell -Verb RunAs -ArgumentList $lista -PassThru -Wait
  exit $p.ExitCode
}
$saida = 0
try {
  if (Get-ScheduledTask -TaskName $Tarefa -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName $Tarefa
    Unregister-ScheduledTask -TaskName $Tarefa -Confirm:$false
  }
  Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Node } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  Get-Process -Name 'llama-server' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith("$Programa\ia\") } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  $config = Join-Path $Programa 'ia\ia.json'
  if (Test-Path $config) {
    # O modelo da IA é grande e pode estar em outro disco: sai o arquivo, e a pasta se ficar vazia.
    $modelo = ([IO.File]::ReadAllText($config) | ConvertFrom-Json).modelo
    if ($modelo -like '*\Qwen3.5-*.gguf' -and (Test-Path $modelo)) {
      Remove-Item $modelo -Force
      $pasta = Split-Path $modelo -Parent
      if (-not (Get-ChildItem $pasta -Force)) { Remove-Item $pasta -Force }
    }
  }
  $ts = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
  # Só fecha a porta do servidor; o Tailscale continua instalado.
  if ((Test-Path $ts) -and (Test-Path (Join-Path $Raiz 'dados\endereco.txt'))) { & $ts funnel --https=443 off | Out-Host }
  $privado = Join-Path $Raiz 'dados\endereco-central.txt'
  if ((Test-Path $ts) -and (Test-Path $privado)) { & $ts serve --https=8443 off | Out-Host; Remove-Item $privado -Force }
  if (Test-Path $Programa) { Remove-Item $Programa -Recurse -Force }
  $atalho = Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Painel do Patrimonio.url'
  if (Test-Path $atalho) { Remove-Item $atalho -Force }
  Write-Host 'O servidor foi removido.' -ForegroundColor Green
  Write-Host "Seus dados e backups continuam em $Raiz\dados. Apague a pasta só se tiver certeza."
} catch {
  Write-Host "Não deu certo: $($_.Exception.Message)" -ForegroundColor Red
  $saida = 1
}
if (-not $Silencioso) { Read-Host 'Aperte Enter para fechar' | Out-Null }
exit $saida
