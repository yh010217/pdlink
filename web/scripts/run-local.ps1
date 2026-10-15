$ErrorActionPreference = 'Stop'
$webRoot = Split-Path $PSScriptRoot -Parent
$envFile = Join-Path $webRoot '.env.local'
if (!(Test-Path $envFile)) { throw "Missing $envFile" }
Get-Content $envFile | ForEach-Object {
    if ($_ -match '^(DB_URL|DB_USERNAME|DB_PASSWORD)=(.*)$') {
        [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
    }
}
Push-Location (Join-Path $webRoot 'server')
try {
    & ./gradlew.bat bootRun '--args=--spring.profiles.active=local'
    if ($LASTEXITCODE -ne 0) { throw "Server exited with code $LASTEXITCODE" }
} finally { Pop-Location }
