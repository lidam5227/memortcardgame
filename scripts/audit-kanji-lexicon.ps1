$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$issues = New-Object System.Collections.Generic.List[string]

# 1) ext.js must match build TSV
$build = Join-Path $root "scripts\build-kanji-lexicon-ext.ps1"
$buildTxt = [IO.File]::ReadAllText($build, [Text.UTF8Encoding]::new($false))
$tsv = [regex]::Match($buildTxt, "(?s)'@ -split").Groups[0].Value
$rows = @()
$inHere = $false
foreach ($line in ($buildTxt -split "`n")) {
  if ($line -match "^\$rows = @'") { $inHere = $true; continue }
  if ($inHere -and $line -match "^'@") { break }
  if ($inHere -and $line.Trim()) { $rows += $line.Trim() }
}

$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$ext = @{}
foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root "kanji-lexicon-ext.js")))) {
  $ext[$m.Groups[1].Value] = @{ kun = $m.Groups[3].Value; on = $m.Groups[4].Value; mean = $m.Groups[2].Value }
}

foreach ($row in $rows) {
  $p = $row -split '\|', 4
  if ($p.Count -lt 4) { continue }
  $ch, $mean, $kun, $on = $p
  if (-not $ext.ContainsKey($ch)) { [void]$issues.Add("EXT MISSING: $ch"); continue }
  $e = $ext[$ch]
  if ($e.kun -ne $kun -or $e.on -ne $on) {
    [void]$issues.Add("EXT!=TSV $ch | TSV kun=$kun on=$on | JS kun=$($e.kun) on=$($e.on)")
  }
}

# 2) combined lexicon checks
$lex = @{}
foreach ($f in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root $f)))) {
    $lex[$m.Groups[1].Value] = @{ kun = $m.Groups[3].Value; on = $m.Groups[4].Value; file = $f }
  }
}

foreach ($ch in $lex.Keys) {
  $d = $lex[$ch]
  if ($d.kun -eq $d.on -and $d.kun -ne "—" -and $d.kun.Length -gt 1) {
    [void]$issues.Add("KUN=ON: $ch = $($d.kun) ($($d.file))")
  }
  foreach ($side in @("kun", "on")) {
    $v = $d[$side]
    if ($v -eq "—") { continue }
    foreach ($part in ($v -split "·")) {
      if ($part -match '[\u4E00-\u9FFF\u30A0-\u30FF]') {
        [void]$issues.Add("NON-HIRA in $side $ch : $part")
      }
    }
  }
}

# 3) documented likely-wrong (curated; fix in TSV)
if ($lex.ContainsKey("犬") -and $lex["犬"].on -ne "—") {
  [void]$issues.Add("WRONG 犬 on=$($lex['犬'].on) (should be —)")
}

$out = Join-Path $PSScriptRoot "_kanji-lexicon-review.txt"
$issues | Set-Content $out -Encoding UTF8
Write-Host "Issues/reviews: $($issues.Count)"
$issues | ForEach-Object { Write-Host $_ }