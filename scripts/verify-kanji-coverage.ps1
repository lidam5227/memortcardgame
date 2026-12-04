$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot "extract-missing-kanji.ps1") | Out-Null
$missing = Get-Content (Join-Path $PSScriptRoot "_missing-kanji.txt") -Encoding UTF8

$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:'
$lex = Get-Content -Raw (Join-Path $root "kanji-lexicon.js") -Encoding UTF8
$ext = Get-Content -Raw (Join-Path $root "kanji-lexicon-ext.js") -Encoding UTF8
$base = [System.Collections.Generic.HashSet[string]]::new()
$extra = [System.Collections.Generic.HashSet[string]]::new()
foreach ($m in $keyRe.Matches($lex)) { [void]$base.Add($m.Groups[1].Value) }
[void]$base.Remove("障2")
foreach ($m in $keyRe.Matches($ext)) { [void]$extra.Add($m.Groups[1].Value) }

$overlap = $extra | Where-Object { $base.Contains($_) }
if ($overlap) { throw "Overlap with base: $($overlap -join ', ')" }

$stillMissing = $missing | Where-Object { -not $extra.Contains($_) }
if ($stillMissing) { throw "EXT missing: $($stillMissing -join '')" }

$total = $base.Count + $extra.Count
Write-Host "EXT entries: $($extra.Count)"
Write-Host "Base entries: $($base.Count)"
Write-Host "Combined: $total (expect 380)"
if ($total -ne 380) { throw "Count mismatch" }