# Usado pelos outros scripts: fecha os programas deste servidor e apaga pastas que o Windows ainda pode estar soltando.

# Só fecha o que abriu de $Caminho (arquivo ou pasta). Um programa que se fecha sozinho no meio não é erro: o que importa é não sobrar nenhum.
function Stop-Program([string]$Nome, [string]$Caminho, [int]$Segundos = 20) {
  $limite = (Get-Date).AddSeconds($Segundos)
  while ($true) {
    $abertos = @(Get-Process -Name $Nome -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($Caminho, [StringComparison]::OrdinalIgnoreCase) })
    if ($abertos.Count -eq 0) { return }
    if ((Get-Date) -gt $limite) { throw "O programa $Nome não fechou. Reinicie o PC e tente de novo." }
    foreach ($p in $abertos) { try { Stop-Process -Id $p.Id -Force -ErrorAction Stop } catch { Write-Verbose $_.Exception.Message } }
    Start-Sleep -Milliseconds 250
  }
}

# O antivírus ou um programa que acabou de fechar podem segurar um arquivo por instantes.
function Remove-Folder([string]$Pasta, [int]$Tentativas = 20) {
  foreach ($i in 1..$Tentativas) {
    if (-not (Test-Path $Pasta)) { return }
    try { Remove-Item $Pasta -Recurse -Force -ErrorAction Stop; return }
    catch { if ($i -eq $Tentativas) { throw }; Start-Sleep -Milliseconds 500 }
  }
}
