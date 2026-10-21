[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$checks = @(
    @{ Name = 'Frontend'; Uri = 'http://localhost:3000/' },
    @{ Name = 'Catalog'; Uri = 'http://localhost:3000/catalog' },
    @{ Name = 'Cart'; Uri = 'http://localhost:3000/cart' },
    @{ Name = 'Account'; Uri = 'http://localhost:3000/account' },
    @{ Name = 'Admin'; Uri = 'http://localhost:3000/admin' },
    @{ Name = 'Backend health'; Uri = 'http://localhost:8080/actuator/health' },
    @{ Name = 'Products API'; Uri = 'http://localhost:8080/api/products' }
)

foreach ($check in $checks) {
    $response = Invoke-WebRequest -Uri $check.Uri -UseBasicParsing -TimeoutSec 10
    if ($response.StatusCode -ne 200) { throw "$($check.Name) returned HTTP $($response.StatusCode)." }
    Write-Host "[OK] $($check.Name) - $($check.Uri)" -ForegroundColor Green
}
