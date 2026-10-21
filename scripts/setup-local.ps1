[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$toolsRoot = Join-Path $projectRoot '.tools'
$cacheRoot = Join-Path $toolsRoot 'cache'
$jdkRoot = Join-Path $toolsRoot 'jdk'
$mavenRoot = Join-Path $toolsRoot 'maven'
$mongoRoot = Join-Path $toolsRoot 'mongodb'

function Get-Archive {
    param([string]$Uri, [string]$Destination)
    if (Test-Path -LiteralPath $Destination) { return }
    Write-Host "Downloading $Uri"
    Invoke-WebRequest -Uri $Uri -OutFile $Destination -UseBasicParsing
}

function Expand-ToolArchive {
    param([string]$Archive, [string]$Destination, [string]$Executable)
    $resolvedDestination = [System.IO.Path]::GetFullPath($Destination)
    $resolvedToolsRoot = [System.IO.Path]::GetFullPath($toolsRoot) + [System.IO.Path]::DirectorySeparatorChar
    if (-not ($resolvedDestination + [System.IO.Path]::DirectorySeparatorChar).StartsWith($resolvedToolsRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Unsafe tool destination: $resolvedDestination"
    }
    if (Test-Path -LiteralPath (Join-Path $Destination $Executable)) { return }
    if (Test-Path -LiteralPath $Destination) { Remove-Item -LiteralPath $Destination -Recurse -Force }
    New-Item -ItemType Directory -Path $Destination | Out-Null
    $extractRoot = Join-Path $cacheRoot ([System.IO.Path]::GetFileNameWithoutExtension($Archive))
    if (Test-Path -LiteralPath $extractRoot) { Remove-Item -LiteralPath $extractRoot -Recurse -Force }
    New-Item -ItemType Directory -Path $extractRoot | Out-Null
    Expand-Archive -LiteralPath $Archive -DestinationPath $extractRoot -Force
    $source = Get-ChildItem -LiteralPath $extractRoot -Directory | Select-Object -First 1
    if (-not $source) { throw "Archive $Archive does not contain a tool directory." }
    Get-ChildItem -LiteralPath $source.FullName -Force | Move-Item -Destination $Destination
    Remove-Item -LiteralPath $extractRoot -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $toolsRoot, $cacheRoot | Out-Null

$jdkArchive = Join-Path $cacheRoot 'temurin-jdk-21.zip'
$mavenArchive = Join-Path $cacheRoot 'apache-maven-3.10.0-bin.zip'
$mongoArchive = Join-Path $cacheRoot 'mongodb-windows-x86_64-8.0.34.zip'

Get-Archive 'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse' $jdkArchive
Get-Archive 'https://dlcdn.apache.org/maven/maven-3/3.10.0/binaries/apache-maven-3.10.0-bin.zip' $mavenArchive
Get-Archive 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.34.zip' $mongoArchive

Expand-ToolArchive $jdkArchive $jdkRoot 'bin\java.exe'
Expand-ToolArchive $mavenArchive $mavenRoot 'bin\mvn.cmd'
Expand-ToolArchive $mongoArchive $mongoRoot 'bin\mongod.exe'

$env:JAVA_HOME = $jdkRoot
$maven = Join-Path $mavenRoot 'bin\mvn.cmd'

if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'frontend\node_modules'))) {
    & npm.cmd ci --prefix (Join-Path $projectRoot 'frontend')
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
}

& $maven -f (Join-Path $projectRoot 'backend\pom.xml') package
if ($LASTEXITCODE -ne 0) { throw 'Backend build failed.' }

Write-Host ''
Write-Host 'Local toolchain is ready:' -ForegroundColor Green
Write-Host "  Java:   $jdkRoot"
Write-Host "  Maven:  $mavenRoot"
Write-Host "  MongoDB: $mongoRoot"
Write-Host 'Run .\scripts\start-local.ps1 to start PlayStation System.'
