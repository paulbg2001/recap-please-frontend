# Build local (backend + frontend) si deploy pe VPS in /opt/recap-please, la https://recap.kipalabs.com.
#   .\deploy.ps1               # tot: teste, build, upload, repornire, reincarcare Caddy
#   .\deploy.ps1 -SkipTests    # fara ./mvnw test (demo, graba)
#   .\deploy.ps1 -SkipBuild    # urca ce e deja construit
param(
    [string]$Server = 'paulbg@45.8.46.199',
    [string]$PublicUrl = 'https://recap.kipalabs.com',
    [switch]$SkipTests,
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$AppDir = '/opt/recap-please'
# deploy/ sta in recap-please-frontend; backend-ul e repo-ul vecin
$Frontend = Split-Path $PSScriptRoot -Parent
$Root = Split-Path $Frontend -Parent
$Backend = Join-Path $Root 'recap-please-backend'
$sshOpts = @('-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=4')

function Run([string]$exe, [string[]]$arguments) {
    $ErrorActionPreference = 'Continue'
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "$exe $($arguments -join ' ') a esuat (exit $LASTEXITCODE)" }
}

if (-not $SkipBuild) {
    Write-Host '==> Build backend'
    Push-Location $Backend
    try {
        $mvnArgs = @('-q', 'clean', 'package')
        if ($SkipTests) { $mvnArgs += '-DskipTests' }
        Run '.\mvnw.cmd' $mvnArgs
    } finally { Pop-Location }

    Write-Host '==> Build frontend'
    Push-Location $Frontend
    # Variabilele din proces au prioritate fata de .env.local (care tine adresa locala)
    $env:VITE_API_URL = $PublicUrl
    try { Run 'npm.cmd' @('run', 'build') } finally {
        Remove-Item Env:VITE_API_URL
        Pop-Location
    }
}

$jar = Get-ChildItem (Join-Path $Backend 'target') -Filter '*.jar' | Where-Object { $_.Name -notlike '*.original' } | Select-Object -First 1
if (-not $jar) { throw 'Nu gasesc jar-ul in recap-please-backend/target' }
$dist = Join-Path $Frontend 'dist'
if (-not (Test-Path (Join-Path $dist 'index.html'))) { throw 'Nu gasesc recap-please-frontend/dist/index.html' }

Write-Host "==> Server: $Server"
Run ssh @($sshOpts + $Server, "sudo mkdir -p $AppDir && sudo chown `$(id -un) $AppDir && rm -rf $AppDir/upload && mkdir -p $AppDir/upload")

Write-Host '==> Upload'
Run scp @($sshOpts + '-r' + @('docker-compose.yml', 'Caddyfile', '.env.example', 'manage.sh', 'caddy') + "${Server}:$AppDir/")
Run scp @($sshOpts + $jar.FullName + "${Server}:$AppDir/upload/app.jar")
Run scp @($sshOpts + '-r' + $dist + "${Server}:$AppDir/upload/web")

# Fara CRLF de pe Windows; jar-ul si frontend-ul se schimba deodata, apoi repornire
Write-Host '==> Pornire'
$remote = @(
    "cd $AppDir",
    "sed -i 's/\r$//' manage.sh docker-compose.yml Caddyfile .env.example caddy/*.caddy",
    'chmod +x manage.sh',
    'mv upload/app.jar app.jar',
    'rm -rf web && mv upload/web web && rmdir upload',
    './manage.sh up',
    './manage.sh proxy-reload'
) -join ' && '
Run ssh @($sshOpts + $Server, $remote)

Write-Host "==> Gata: $PublicUrl (loguri: ssh $Server '$AppDir/manage.sh logs')"
