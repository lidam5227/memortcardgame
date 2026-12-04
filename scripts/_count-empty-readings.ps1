$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$words = [regex]::Match([IO.File]::ReadAllText((Join-Path $root "words-data.js")), '(?s)GAME_WORDS_RAW = `(.*?)`').Groups[1].Value
$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$lex = @{}
foreach ($f in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root $f)))) {
    $lex[$m.Groups[1].Value] = @{ kun = $m.Groups[3].Value; on = $m.Groups[4].Value }
  }
}
$kunDash = @(); $onDash = @()
foreach ($e in $lex.GetEnumerator()) {
  if ($e.Value.kun -eq "—") { $kunDash += $e.Key }
  if ($e.Value.on -eq "—") { $onDash += $e.Key }
}
Write-Host "kun —:" $kunDash.Count
Write-Host "on —:" $onDash.Count
$kunDash | Sort-Object | ForEach-Object { Write-Host $_ }