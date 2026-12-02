$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$sync = Join-Path $PSScriptRoot "sync-github.ps1"

Write-Host "Watching for unsaved git changes → GitHub (Ctrl+C to stop)"
Write-Host "Folder: $root"
Write-Host "Repo: https://github.com/lidam5227/memortcardgame"
Write-Host ""

$cooldown = 0
while ($true) {
  Start-Sleep -Seconds 2
  if ($cooldown -gt 0) {
    $cooldown--
    continue
  }
  $git = "C:\Program Files\Git\bin\git.exe"
  if (-not (Test-Path $git)) { $git = "git" }
  Push-Location $root
  $status = & $git status --porcelain 2>&1
  Pop-Location
  if (-not $status) { continue }
  Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Changes detected, syncing in 3s..."
  Start-Sleep -Seconds 3
  & $sync
  $cooldown = 5
}