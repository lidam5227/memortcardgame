param(
  [string]$Message = "Sync local changes",
  [switch]$Quiet
)

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$git = "C:\Program Files\Git\bin\git.exe"
if (-not (Test-Path $git)) { $git = "git" }

Set-Location $root
if (-not (Test-Path ".git")) {
  if (-not $Quiet) { Write-Host "Not a git repo: $root" }
  exit 0
}

$status = & $git status --porcelain 2>&1
if (-not $status) {
  if (-not $Quiet) { Write-Host "Nothing to sync." }
  exit 0
}

& $git add -A
$stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
$fullMsg = "$Message ($stamp)"

& $git -c user.name="lidam5227" -c user.email="lidam5227@users.noreply.github.com" commit -m $fullMsg 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  if (-not $Quiet) { Write-Host "Commit skipped or failed." }
  exit 0
}

$pushOut = & $git push origin main 2>&1
if ($LASTEXITCODE -eq 0) {
  if (-not $Quiet) { Write-Host "Pushed to GitHub: lidam5227/memortcardgame" }
} else {
  if (-not $Quiet) { Write-Host $pushOut }
  exit 1
}