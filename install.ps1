<#
.SYNOPSIS
    One-shot installer for the FakeVoiceState Vencord userplugin (Windows).

.DESCRIPTION
    Clones Vencord if needed, drops this plugin into src/userplugins, builds,
    and creates the dist/package.json that Vesktop requires but `pnpm build`
    does not emit.

.EXAMPLE
    .\install.ps1
    .\install.ps1 -VencordDir "C:\Users\me\Documents\Vencord"
#>

[CmdletBinding()]
param(
    [string]$VencordDir = (Join-Path $env:USERPROFILE "Vencord")
)

$ErrorActionPreference = "Stop"

$PluginName = "fakeVoiceState"
$PluginSrc  = $PSScriptRoot

function Info($msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "Error: $msg" -ForegroundColor Red; exit 1 }

foreach ($cmd in @("git", "node", "pnpm")) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Fail "'$cmd' is not installed or not on PATH. See the README for prerequisites."
    }
}

$nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 22) { Fail "Node.js 22+ required, found $(node -v)." }

if (-not (Test-Path $VencordDir)) {
    Info "Cloning Vencord into $VencordDir"
    git clone --depth 1 https://github.com/Vendicated/Vencord $VencordDir
    if ($LASTEXITCODE -ne 0) { Fail "git clone failed." }
}

if (-not (Test-Path (Join-Path $VencordDir "package.json"))) {
    Fail "$VencordDir does not look like a Vencord checkout."
}

Info "Installing dependencies"
Push-Location $VencordDir
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "pnpm install failed." }
Pop-Location

$target = Join-Path $VencordDir "src\userplugins\$PluginName"
if ($PluginSrc -ne $target) {
    Info "Copying plugin into src\userplugins\$PluginName"
    if (Test-Path $target) { Remove-Item $target -Recurse -Force }
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    # Copy every file except the installers and VCS/build noise. Listing names
    # explicitly here would silently drop anything added later.
    $skip = @("install.sh", "install.ps1")
    Get-ChildItem -Path $PluginSrc -File |
        Where-Object { $skip -notcontains $_.Name } |
        ForEach-Object { Copy-Item $_.FullName $target }
}

Info "Building Vencord"
Push-Location $VencordDir
pnpm build
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "pnpm build failed." }
Pop-Location

# Vesktop's isValidVencordInstall() requires package.json alongside the four
# vencordDesktop* files; pnpm build does not emit it, so without this Vesktop
# silently replaces the whole dist with a stock download and the plugin vanishes.
$distPkg = Join-Path $VencordDir "dist\package.json"
[System.IO.File]::WriteAllText($distPkg, "{}")
Info "Wrote dist\package.json (required by Vesktop)"

Write-Host ""
Write-Host "Done." -ForegroundColor Green
Write-Host "Build is at: $VencordDir\dist"
Write-Host ""
Write-Host "Next steps:"
Write-Host "  Vesktop  - Settings -> Developer Options -> Vencord Location -> Change"
Write-Host "             -> select: $VencordDir\dist"
Write-Host "             then FULLY restart Vesktop (quit from the tray icon)."
Write-Host "  Discord  - run: cd `"$VencordDir`"; pnpm inject"
Write-Host ""
Write-Host 'Then enable "FakeVoiceState" in Vencord -> Plugins and restart once more.'
