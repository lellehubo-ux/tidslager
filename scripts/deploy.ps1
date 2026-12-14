# Deploys the built apps to GitHub Pages. Run from the repo root in PowerShell:
#   .\scripts\deploy.ps1            # both builds
#   .\scripts\deploy.ps1 -Only enkel
# Each build is committed on top of the deploy repo's main branch (never a force push).
param(
  [ValidateSet('standard', 'enkel', 'both')]
  [string]$Only = 'both'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$targets = @{
  standard = @{ repo = 'tidslager-app';   build = 'build' }
  enkel    = @{ repo = 'tidslager-enkel'; build = 'build:enkel' }
}
$profiles = if ($Only -eq 'both') { @('standard', 'enkel') } else { @($Only) }

# Deploy only committed code, so a tag (e.g. enkel-v1.0) can point at exactly what is live.
if (git -C $root status --porcelain) { throw 'Uncommitted changes in the working tree. Commit first, nothing deployed.' }
$src = git -C $root rev-parse --short HEAD

npm test
if ($LASTEXITCODE -ne 0) { throw 'Tests failed, nothing deployed.' }

foreach ($id in $profiles) {
  $repo = $targets[$id].repo
  Write-Host "== $id -> lellehubo-ux/$repo"
  npm run $targets[$id].build
  if ($LASTEXITCODE -ne 0) { throw "Build failed for $id" }

  $work = Join-Path ([System.IO.Path]::GetTempPath()) "tidslager-deploy-$repo"
  if (Test-Path $work) { Remove-Item -Recurse -Force $work }
  git clone --quiet "https://github.com/lellehubo-ux/$repo.git" $work
  if ($LASTEXITCODE -ne 0) { throw "Clone failed for $repo" }

  Push-Location $work
  try {
    git rm -rq --ignore-unmatch .
    Copy-Item -Recurse -Force (Join-Path $root "dist/$id/*") .
    New-Item -ItemType File -Name '.nojekyll' -Force | Out-Null
    git add -A
    git diff --cached --quiet
    if ($LASTEXITCODE -eq 0) { Write-Host 'No changes to deploy.'; continue }
    git commit --quiet -m "deploy: $id build $(Get-Date -Format 'yyyy-MM-dd HH:mm') from $src"
    git push --quiet origin main
    if ($LASTEXITCODE -ne 0) { throw "Push failed for $repo" }
    Write-Host "Deployed. Live in about a minute: https://lellehubo-ux.github.io/$repo/"
  } finally {
    Pop-Location
  }
}
