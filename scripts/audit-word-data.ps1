$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$wordsPath = Join-Path $root "words-data.js"
$lexPath = Join-Path $root "kanji-lexicon.js"
$extPath = Join-Path $root "kanji-lexicon-ext.js"

$t = [IO.File]::ReadAllText($wordsPath, [Text.UTF8Encoding]::new($false))
$inner = [regex]::Match($t, '(?s)GAME_WORDS_RAW = `(.*?)`').Groups[1].Value.Trim()
$lines = $inner -split "`n"

$issues = @()

for ($i = 0; $i -lt $lines.Count; $i++) {
  $line = $lines[$i].Trim()
  if (-not $line) { continue }
  $parts = $line -split '\|', 5
  if ($parts.Count -ne 5) {
    $issues += "LINE $($i+1): bad field count ($($parts.Count)): $line"
    continue
  }
  $k, $mean, $read, $ex, $ko = $parts
  if (-not $k -or -not $mean -or -not $read -or -not $ex -or -not $ko) {
    $issues += "LINE $($i+1): empty field: $k"
  }
  if ($ex -notmatch [regex]::Escape($k.Substring(0,1)) -and $k.Length -gt 1) {
    # weak check skipped for some grammar
  }
  if ($read -match '^—$' -or $read -match '^\s*$') {
    $issues += "LINE $($i+1): missing reading for $k"
  }
}

$keys = @{}
foreach ($line in $lines) {
  if (-not $line.Trim()) { continue }
  $k = ($line -split '\|')[0]
  if ($keys.ContainsKey($k)) { $issues += "DUPE WORD: $k" }
  else { $keys[$k] = $true }
}

$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$kanji = @{}
foreach ($path in @($lexPath, $extPath)) {
  $txt = [IO.File]::ReadAllText($path, [Text.UTF8Encoding]::new($false))
  foreach ($m in $keyRe.Matches($txt)) {
    $ch = $m.Groups[1].Value
    $mean = $m.Groups[2].Value
    $kun = $m.Groups[3].Value
    $on = $m.Groups[4].Value
    if ($kanji.ContainsKey($ch)) { $issues += "DUPE KANJI KEY: $ch" }
  $kanji[$ch] = @{ mean = $mean; kun = $kun; on = $on }
  }
}

# all han in words
$need = New-Object System.Collections.Generic.HashSet[string]
foreach ($line in $lines) {
  if (-not $line.Trim()) { continue }
  $k = ($line -split '\|')[0]
  foreach ($ch in $k.ToCharArray()) {
    if ([int][char]$ch -ge 0x4E00 -and [int][char]$ch -le 0x9FFF) { [void]$need.Add([string]$ch) }
  }
}

foreach ($ch in $need) {
  if (-not $kanji.ContainsKey($ch)) {
    $issues += "KANJI NO LEX: $ch"
    continue
  }
  $d = $kanji[$ch]
  if ($d.mean -eq "—" -or [string]::IsNullOrWhiteSpace($d.mean)) { $issues += "KANJI EMPTY MEAN: $ch" }
  if ($d.kun -eq "—" -and $d.on -eq "—") { $issues += "KANJI NO READINGS: $ch" }
}

# suspicious: kun and on identical wrong patterns
foreach ($ch in $kanji.Keys) {
  $d = $kanji[$ch]
  if ($d.kun -eq $d.on -and $d.kun -ne "—" -and $d.kun.Length -gt 1) {
    $issues += "KANJI KUN=ON?: $ch = $($d.kun)"
  }
}

$issues | Set-Content (Join-Path $PSScriptRoot "_audit-issues.txt") -Encoding UTF8
Write-Host "Issues: $($issues.Count)"
$issues | Select-Object -First 80