$root = Split-Path -Parent $PSScriptRoot
$t = [IO.File]::ReadAllText((Join-Path $root "words-data.js"))
$inner = [regex]::Match($t, '(?s)GAME_WORDS_RAW = `(.*?)`').Groups[1].Value.Trim()
$issues = @()
$i = 0
foreach ($line in ($inner -split "`n")) {
  $i++
  if (-not $line.Trim()) { continue }
  $p = $line -split '\|', 5
  $k = $p[0]; $ex = $p[3]
  if ($k.Length -ge 2 -and $ex -notlike "*$k*") {
    $issues += "L$i`t$k`t$ex"
  }
}
$issues | Out-File (Join-Path $root "scripts\_ex-missing.txt") -Encoding utf8
Write-Host $issues.Count