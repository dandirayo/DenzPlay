param([switch]$Apply)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$gameRoot = Join-Path $projectRoot 'games/Endless-Runner'
$assets = Join-Path $gameRoot 'endlessrunner_fileproject/Assets'
$managed = Join-Path $gameRoot 'endlessrunner_standalone/endlessrunner_fileproject_Data/Managed'
$installedAssembly = Join-Path $managed 'Assembly-CSharp.dll'
if (-not (Test-Path -LiteralPath $installedAssembly -PathType Leaf)) {
    throw 'The existing Endless Runner standalone player is required.'
}

$sdkVersion = dotnet --version
if ($LASTEXITCODE -ne 0) { throw 'A .NET SDK is required.' }
$sdkList = dotnet --list-sdks
if ($LASTEXITCODE -ne 0) { throw 'Could not list installed .NET SDKs.' }
$sdkPattern = '^' + [regex]::Escape($sdkVersion) + ' \[(.+)\]$'
$sdk = $sdkList | Select-String -Pattern $sdkPattern | Select-Object -First 1
if (-not $sdk) { throw "Could not locate SDK $sdkVersion." }
$compiler = Join-Path $sdk.Matches[0].Groups[1].Value "$sdkVersion/Roslyn/bincore/csc.dll"

$outputDirectory = Join-Path $projectRoot 'artifacts/endless-runner-hotfix'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null
$output = Join-Path $outputDirectory 'Assembly-CSharp.dll'
$sources = Get-ChildItem -LiteralPath $assets -Recurse -File -Filter '*.cs' |
    Where-Object { $_.FullName -notmatch '[/\\]Editor[/\\]' } |
    Sort-Object FullName | ForEach-Object FullName
$references = Get-ChildItem -LiteralPath $managed -File -Filter '*.dll' |
    Where-Object { $_.Name -notlike 'Assembly-CSharp*.dll' } |
    Sort-Object Name | ForEach-Object { '/reference:' + $_.FullName }

dotnet $compiler /nologo /noconfig /nostdlib+ /target:library /langversion:6 /optimize+ /deterministic+ `
    /define:DENZGAMES_RUNNER_STANDALONE ("/out:" + $output) @references @sources
if ($LASTEXITCODE -ne 0) { throw 'Endless Runner managed build failed.' }
Write-Host "Compiled $output"

if ($Apply) {
    $backup = Join-Path $outputDirectory 'Assembly-CSharp.original.dll'
    if (-not (Test-Path -LiteralPath $backup)) {
        Copy-Item -LiteralPath $installedAssembly -Destination $backup
    }
    Copy-Item -LiteralPath $output -Destination $installedAssembly
    Write-Host "Updated $installedAssembly"
}
