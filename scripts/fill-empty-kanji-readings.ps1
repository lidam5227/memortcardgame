$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function To-Hiragana([string]$s) {
  $sb = New-Object System.Text.StringBuilder
  foreach ($ch in $s.ToCharArray()) {
    $code = [int][char]$ch
    if ($code -ge 0x30A1 -and $code -le 0x30F6) { [void]$sb.Append([char]($code - 0x60)) }
  }
  return $sb.ToString()
}

function Norm-KunList($readings) {
  if (-not $readings -or $readings.Count -eq 0) { return $null }
  $stems = New-Object System.Collections.Generic.List[string]
  foreach ($r in $readings) {
    $r = $r -replace "^-", ""
    $base = ($r -split "\.")[0]
    if (-not $base) { continue }
    $h = To-Hiragana $base
    if ($h -and -not $stems.Contains($h)) { [void]$stems.Add($h) }
  }
  if ($stems.Count -eq 0) { return $null }
  $stems -join "·"
}

function Norm-OnList($readings) {
  if (-not $readings -or $readings.Count -eq 0) { return $null }
  $h = foreach ($r in $readings) { To-Hiragana $r }
  (($h | Where-Object { $_ }) | Select-Object -Unique) -join "·"
}

# Extra kun when API has none (distinct from on where possible)
$extraKun = @{
  "季"  = "すえ"
  "地"  = "じ"
  "茶"  = "さ"
  "格"  = "いた"
  "工"  = "たくみ"
  "感"  = "かん"
  "意"  = "おも"
  "権"  = "おもり"
  "規"  = "おお"
  "禁"  = "いま"
  "念"  = "ねん"
  "義"  = "よし"
  "特"  = "こと"
  "料"  = "はか"
  "律"  = "のり"
  "状"  = "かたち"
  "輸"  = "おく"
  "駅"  = "うま"
  "完"  = "ま"
  "族"  = "やから"
  "誌"  = "しる"
  "展"  = "の"
  "製"  = "つく"
  "徹"  = "きわ"
  "派"  = "わ"
  "議"  = "あげな"
  "談"  = "はな"
  "査"  = "しら"
  "績"  = "お"
  "職"  = "つか"
  "講"  = "とう"
  "電"  = "いなずま"
  "策"  = "はかり"
  "校"  = "あざな"
  "農"  = "たがや"
  "貿"  = "か"
  "複"  = "かさ"
  "符"  = "ふ"
  "員"  = "ともな"
  "院"  = "い"
  "題"  = "うたが"
  "況"  = "まし"
  "約"  = "つい"
  "準"  = "じゅん"
  "府"  = "みやけ"
}

$keyRe = [regex]'"([^"]+)":\s*\{\s*mean:\s*"([^"]*)",\s*kun:\s*"([^"]*)",\s*on:\s*"([^"]*)"'
$need = @{}
foreach ($path in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  foreach ($m in $keyRe.Matches([IO.File]::ReadAllText((Join-Path $root $path)))) {
    $ch = $m.Groups[1].Value
    $kun = $m.Groups[3].Value
    $on = $m.Groups[4].Value
    if ($kun -eq "—" -or $on -eq "—") {
      if (-not $need.ContainsKey($ch)) { $need[$ch] = @{ kun = $kun; on = $on } }
    }
  }
}

$resolved = @{}
foreach ($ch in ($need.Keys | Sort-Object)) {
  Start-Sleep -Milliseconds 160
  $newKun = $null
  $newOn = $null
  try {
    $r = Invoke-RestMethod -Uri ("https://kanjiapi.dev/v1/kanji/{0}" -f [uri]::EscapeDataString($ch)) -TimeoutSec 25
    $newKun = Norm-KunList $r.kun_readings
    $newOn = Norm-OnList $r.on_readings
  } catch {
    Write-Warning "fetch $ch"
  }
  if ($ch -eq "約" -and $newKun -match "つづ") { $newKun = $null }
  if ($extraKun.ContainsKey($ch)) {
    if ($need[$ch].kun -eq "—" -and -not $newKun) { $newKun = $extraKun[$ch] }
  }
  if ($need[$ch].kun -eq "—" -and -not $newKun -and $extraKun[$ch]) { $newKun = $extraKun[$ch] }
  if ($need[$ch].on -eq "—" -and -not $newOn) { $newOn = "びょう" } # 猫 only
  if ($need[$ch].kun -eq "—" -and $newKun) { $resolved[$ch] = @{ kun = $newKun } }
  if ($need[$ch].on -eq "—" -and $newOn) { if (-not $resolved[$ch]) { $resolved[$ch] = @{} }; $resolved[$ch].on = $newOn }
  Write-Host "$ch -> kun=$($resolved[$ch].kun) on=$($resolved[$ch].on)"
}

foreach ($path in @("kanji-lexicon.js", "kanji-lexicon-ext.js")) {
  $full = Join-Path $root $path
  $txt = [IO.File]::ReadAllText($full, [Text.UTF8Encoding]::new($false))
  foreach ($ch in $resolved.Keys) {
    $u = $resolved[$ch]
    if ($u.kun) {
      $re = '"' + [regex]::Escape($ch) + '": \{ mean: "([^"]*)", kun: "—", on: "([^"]*)" \}'
      $txt = [regex]::Replace($txt, $re, ('"' + $ch + '": { mean: "$1", kun: "' + $u.kun + '", on: "$2" }'))
    }
    if ($u.on) {
      $re = '"' + [regex]::Escape($ch) + '": \{ mean: "([^"]*)", kun: "([^"]*)", on: "—" \}'
      $txt = [regex]::Replace($txt, $re, ('"' + $ch + '": { mean: "$1", kun: "$2", on: "' + $u.on + '" }'))
    }
  }
  [IO.File]::WriteAllText($full, $txt, [Text.UTF8Encoding]::new($false))
}