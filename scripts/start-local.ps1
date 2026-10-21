[CmdletBinding()]
param([switch]$NoOpen)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$jdkRoot = Join-Path $projectRoot '.tools\jdk'
$mongoExe = Join-Path $projectRoot '.tools\mongodb\bin\mongod.exe'
$javaExe = Join-Path $jdkRoot 'bin\java.exe'
$jarPath = Join-Path $projectRoot 'backend\target\playstation-system-api-1.0.0.jar'
$dataPath = Join-Path $projectRoot '.data\mongodb'
$logPath = Join-Path $projectRoot '.logs'
$runPath = Join-Path $projectRoot '.run'

function Test-Port {
    param([int]$Port)
    return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}

function Wait-Endpoint {
    param([string]$Uri, [int]$Seconds = 60)
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $Uri -UseBasicParsing -TimeoutSec 3
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) { return }
        } catch { Start-Sleep -Milliseconds 500 }
    }
    throw "Timed out waiting for $Uri"
}

if (-not (Test-Path -LiteralPath $mongoExe) -or -not (Test-Path -LiteralPath $javaExe)) {
    throw 'Local tools are missing. Run .\scripts\setup-local.ps1 first.'
}
if (-not (Test-Path -LiteralPath $jarPath)) {
    throw 'Backend package is missing. Run .\scripts\setup-local.ps1 first.'
}

New-Item -ItemType Directory -Force -Path $dataPath, $logPath, $runPath | Out-Null

if (-not (Test-Port 27017)) {
    $mongo = Start-Process -FilePath $mongoExe -ArgumentList @('--dbpath', $dataPath, '--bind_ip', '127.0.0.1', '--port', '27017', '--logpath', (Join-Path $logPath 'mongodb.log'), '--logappend') -WindowStyle Hidden -PassThru
    Set-Content -LiteralPath (Join-Path $runPath 'mongodb.pid') -Value $mongo.Id
}

if (-not (Test-Port 8080)) {
    $backend = Start-Process -FilePath $javaExe -ArgumentList @('-jar', $jarPath) -WorkingDirectory (Join-Path $projectRoot 'backend') -RedirectStandardOutput (Join-Path $logPath 'backend-out.log') -RedirectStandardError (Join-Path $logPath 'backend-error.log') -WindowStyle Hidden -PassThru
    Set-Content -LiteralPath (Join-Path $runPath 'backend.pid') -Value $backend.Id
}
Wait-Endpoint 'http://localhost:8080/actuator/health' 90

if (-not (Test-Port 3000)) {
    $frontend = Start-Process -FilePath 'npm.cmd' -ArgumentList @('run', 'dev', '--', '--port', '3000') -WorkingDirectory (Join-Path $projectRoot 'frontend') -RedirectStandardOutput (Join-Path $logPath 'frontend-out.log') -RedirectStandardError (Join-Path $logPath 'frontend-error.log') -WindowStyle Hidden -PassThru
    Set-Content -LiteralPath (Join-Path $runPath 'frontend.pid') -Value $frontend.Id
}
Wait-Endpoint 'http://localhost:3000' 90

Write-Host 'PlayStation System is running locally.' -ForegroundColor Green
Write-Host '  Website: http://localhost:3000'
Write-Host '  API:     http://localhost:8080/api/products'
Write-Host '  MongoDB: mongodb://localhost:27017/playstation_system'

if (-not $NoOpen) { Start-Process 'http://localhost:3000' }
