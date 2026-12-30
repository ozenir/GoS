# Prepara a volta para a versão anterior do servidor: para tudo, faz um backup e desfaz a última mudança do banco.
# As contas, as finanças e a Central ficam. Os alertas e as medições de saúde ficam só no backup.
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
$parou = $false
try {
  if (-not $Silencioso -and (Read-Host 'Voltar o servidor para a versão anterior? Os alertas e as medições da Central ficam só no backup. (S/N)') -notmatch '^\s*s') { exit 0 }
  Disable-ScheduledTask -TaskName $Tarefa | Out-Null
  $parou = $true
  Stop-ScheduledTask -TaskName $Tarefa
  Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Node } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  # O motor da IA, se estiver aberto. O servidor abre outro na próxima pergunta.
  Get-Process -Name 'llama-server' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith("$Programa\ia\") } | ForEach-Object { Stop-Process -Id $_.Id -Force; $_.WaitForExit(10000) | Out-Null }
  & $Node --disable-warning=ExperimentalWarning (Join-Path $Programa 'src\desfazer.ts') (Join-Path $Raiz 'dados') | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'o banco não foi alterado' }
  $ts = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
  $privado = Join-Path $Raiz 'dados\endereco-central.txt'
  if ((Test-Path $ts) -and (Test-Path $privado)) { & $ts serve --https=8443 off | Out-Host; Remove-Item $privado -Force }
  Write-Host 'Pronto. O servidor está parado: abra agora o "instalar.bat" da versão anterior.' -ForegroundColor Green
} catch {
  Write-Host "Não deu certo: $($_.Exception.Message)" -ForegroundColor Red
  if ($parou) { Enable-ScheduledTask -TaskName $Tarefa | Out-Null; Start-ScheduledTask -TaskName $Tarefa; Write-Host 'O servidor voltou a funcionar como estava.' }
  $saida = 1
}
if (-not $Silencioso) { Read-Host 'Aperte Enter para fechar' | Out-Null }
exit $saida
