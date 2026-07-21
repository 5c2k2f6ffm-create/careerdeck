$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodeExe = "C:\Users\12035\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
$NodeBin = Split-Path -Parent $NodeExe
$PnpmBin = "C:\Users\12035\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin\fallback"
$LocalBin = Join-Path $ProjectRoot ".tools\local-bin"
$NextBin = Join-Path $ProjectRoot "node_modules\next\dist\bin\next"

Set-Location $ProjectRoot

if (-not (Test-Path -LiteralPath $NodeExe)) {
  throw "Cannot find bundled Node.js: $NodeExe"
}

if (-not (Test-Path -LiteralPath (Join-Path $LocalBin "npm.cmd"))) {
  throw "Cannot find local npm compatibility shim: $(Join-Path $LocalBin "npm.cmd")"
}

if (-not (Test-Path -LiteralPath $NextBin)) {
  throw "Cannot find local Next.js starter: $NextBin. Run dependency install first, then start CareerDeck again."
}

$env:PATH = "$LocalBin;$NodeBin;$PnpmBin;$env:PATH"
Write-Host "Starting CareerDeck at http://127.0.0.1:3000/editor/new"
Write-Host "Press Ctrl+C to stop the local server."
& $NodeExe $NextBin dev --hostname 127.0.0.1 --port 3000
