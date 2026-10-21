[CmdletBinding()]
param()

$projectRoot = Split-Path -Parent $PSScriptRoot
$runPath = Join-Path $projectRoot '.run'

foreach ($name in @('frontend', 'backend', 'mongodb')) {
    $pidFile = Join-Path $runPath "$name.pid"
    if (-not (Test-Path -LiteralPath $pidFile)) { continue }
    $processId = [int](Get-Content -LiteralPath $pidFile -Raw)
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($process) {
        Stop-Process -Id $processId -Force
        Write-Host "Stopped $name (PID $processId)."
    }
    Remove-Item -LiteralPath $pidFile -Force
}
