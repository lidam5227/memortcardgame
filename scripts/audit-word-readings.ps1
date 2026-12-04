$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$inner = [regex]::Match([IO.File]::ReadAllText((Join-Path $root "words-data.js")), '(?s)GAME_WORDS_RAW = `(.*?)`').Groups[1].Value.Trim()
$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$lex = @{}
foreach ($f in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root $f)))) {
    $lex[$m.Groups[1].Value] = @{ kun = $m.Groups[3].Value; on = $m.Groups[4].Value }
  }
}

$issues = @()
$i = 0
foreach ($line in ($inner -split "`n")) {
  $line = $line.Trim()
  if (-not $line) { continue }
  $i++
  $p = $line -split '\|', 5
  $k, $mean, $read, $ex, $ko = $p
  if ($read -match '[\u4E00-\u9FFF]') { $issues += "L$i $k : reading has kanji: $read" }
  if ($read -match '[ァ-ヶ]') { $issues += "L$i $k : reading has katakana: $read" }
  $han = [regex]::Matches($k, '[\u4E00-\u9FFF]') | ForEach-Object { $_.Value }
  if ($han.Count -eq 1) {
    $ch = $han[0]
    $d = $lex[$ch]
    if ($d) {
      $kunParts = ($d.kun -split '·') | Where-Object { $_ -and $_ -ne '—' }
      $onParts = ($d.on -split '·') | Where-Object { $_ -and $_ -ne '—' }
      $matchKun = $false
      $matchOn = $false
      foreach ($kp in $kunParts) {
        if ($read.StartsWith($kp) -or $kp.StartsWith($read.TrimEnd('い','う','く','む','る','す','つ','ん','え','お','あ'))) { $matchKun = $true }
        if ($read -like "$kp*") { $matchKun = $true }
      }
      foreach ($op in $onParts) {
        if ($read -like "$op*" -or $read -eq $op) { $matchOn = $true }
      }
      if (-not $matchKun -and -not $matchOn -and $read -notmatch '^[\u3040-\u309Fー]+$') {
        $issues += "L$i $k read=$read | kun=$($d.kun) on=$($d.on)"
      }
    }
  }
}

$issues | Set-Content (Join-Path $PSScriptRoot "_reading-audit.txt") -Encoding UTF8
Write-Host $issues.Count
$issues | Select-Object -First 40