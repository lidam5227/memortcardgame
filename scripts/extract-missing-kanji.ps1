$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$wd = Get-Content -Raw (Join-Path $root "words-data.js") -Encoding UTF8
if ($wd -notmatch '(?s)g\.GAME_WORDS_RAW = `(.*?)`') { throw "GAME_WORDS_RAW not found" }
$raw = $Matches[1]
$hanRe = [regex]'[\u4E00-\u9FFF\u3400-\u4DBF]'
$chars = [System.Collections.Generic.HashSet[string]]::new()
foreach ($line in ($raw -split "`n")) {
  $line = $line.Trim()
  if (-not $line) { continue }
  $key = ($line -split '\|', 2)[0].Trim()
  foreach ($m in $hanRe.Matches($key)) {
    [void]$chars.Add($m.Value)
  }
}
$lex = Get-Content -Raw (Join-Path $root "kanji-lexicon.js") -Encoding UTF8
$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:'
$existing = [System.Collections.Generic.HashSet[string]]::new()
foreach ($m in $keyRe.Matches($lex)) {
  [void]$existing.Add($m.Groups[1].Value)
}
[void]$existing.Remove("障2")
$missing = $chars | Sort-Object { [string]$_ }
$missingOnly = $missing | Where-Object { -not $existing.Contains($_) }
Write-Host "unique han in words: $($chars.Count)"
Write-Host "existing keys: $($existing.Count)"
Write-Host "missing: $($missingOnly.Count)"
$outPath = Join-Path $PSScriptRoot "_missing-kanji.txt"
$missingOnly | Set-Content -Path $outPath -Encoding UTF8
Write-Host "written $outPath"