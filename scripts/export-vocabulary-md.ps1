$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$outPath = Join-Path $root "docs\vocabulary-300.md"

$inner = [regex]::Match(
  [IO.File]::ReadAllText((Join-Path $root "words-data.js"), [Text.UTF8Encoding]::new($false)),
  '(?s)GAME_WORDS_RAW = `(.*?)`'
).Groups[1].Value.Trim()

$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$lex = @{}
foreach ($f in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root $f)))) {
    $lex[$m.Groups[1].Value] = @{
      mean = $m.Groups[2].Value
      kun  = $m.Groups[3].Value
      on   = $m.Groups[4].Value
    }
  }
}

function Get-HanChars([string]$s) {
  [regex]::Matches($s, '[\u4E00-\u9FFF]') | ForEach-Object { $_.Value }
}

function Format-KanjiReads([string]$word) {
  $chars = Get-HanChars $word
  if ($chars.Count -eq 0) { return "—" }
  $parts = foreach ($ch in $chars) {
    $d = $lex[$ch]
    if (-not $d) { "${ch}(—)"; continue }
    "「$ch」훈 $($d.kun) / 음 $($d.on)"
  }
  $parts -join " · "
}

$levels = @(
  @{ name = "N5 (초급)"; start = 1; end = 100 }
  @{ name = "N4 (중급)"; start = 101; end = 200 }
  @{ name = "N3 (중급~)"; start = 201; end = 300 }
)

$lines = New-Object System.Collections.Generic.List[string]
[void]$lines.Add("# 일본어 단어 300 — 한글 뜻 · 읽기 · 한자 훈·음 · 예문")
[void]$lines.Add("")
[void]$lines.Add("메모리 카드 게임 [`words-data.js`](../words-data.js)과 동기화된 단어 목록입니다.")
[void]$lines.Add("한자별 훈독·음독은 [`kanji-lexicon.js`](../kanji-lexicon.js)·[`kanji-lexicon-ext.js`](../kanji-lexicon-ext.js) 기준입니다.")
[void]$lines.Add("**—** = 해당 훈독/음독이 없거나 일반적으로 쓰이지 않음 (임의로 채우지 않음).")
[void]$lines.Add("")
[void]$lines.Add("---")
[void]$lines.Add("")

$allLines = $inner -split "`n" | Where-Object { $_.Trim() }
$n = 0

foreach ($lv in $levels) {
  [void]$lines.Add("## $($lv.name)")
  [void]$lines.Add("")
  [void]$lines.Add("| No | 단어 | 한글 뜻 | 읽기 (가나) | 한자별 훈·음 | 일본어 예문 | 한국어 예문 |")
  [void]$lines.Add("|---:|------|---------|-------------|-------------|-------------|-------------|")
  for ($i = $lv.start - 1; $i -lt $lv.end -and $i -lt $allLines.Count; $i++) {
    $n++
    $p = $allLines[$i].Trim() -split '\|', 5
    $k, $mean, $read, $ex, $exKo = $p
    $kj = (Format-KanjiReads $k) -replace '\|', '\|'
    $row = "| $n | $k | $mean | $read | $kj | $ex | $exKo |"
    [void]$lines.Add($row)
  }
  [void]$lines.Add("")
}

[void]$lines.Add("---")
[void]$lines.Add("")
[void]$lines.Add("## 사용 한자 색인 (훈·음)")
[void]$lines.Add("")
[void]$lines.Add("| 한자 | 한글 뜻 | 훈독 | 음독 |")
[void]$lines.Add("|------|---------|------|------|")

$used = New-Object System.Collections.Generic.HashSet[string]
foreach ($line in $allLines) {
  $k = ($line -split '\|')[0]
  foreach ($ch in (Get-HanChars $k)) { [void]$used.Add($ch) }
}

foreach ($ch in ($used | Sort-Object)) {
  $d = $lex[$ch]
  if (-not $d) { continue }
  [void]$lines.Add("| $ch | $($d.mean) | $($d.kun) | $($d.on) |")
}

$dir = Split-Path $outPath
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
[IO.File]::WriteAllText($outPath, ($lines -join "`n"), [Text.UTF8Encoding]::new($true))
Write-Host "Wrote $outPath ($n words, $($used.Count) kanji)"