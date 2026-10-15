# DEV-P-BARA 배포용 단일 jar 빌드 (T1-13)
#   FE(web/client) 빌드 → BE(web/server) jar 에 포함 → web/server/build/libs/devpbara-server.jar
# 실행 (web 폴더 기준):
#   powershell -ExecutionPolicy Bypass -File scripts/build.ps1
$ErrorActionPreference = 'Stop'
$web = Split-Path -Parent $PSScriptRoot

function Invoke-Step([string]$Title, [string]$Dir, [scriptblock]$Command) {
    Write-Host "==> $Title" -ForegroundColor Cyan
    Push-Location $Dir
    try {
        & $Command
        if ($LASTEXITCODE -ne 0) { throw "$Title 실패 (exit $LASTEXITCODE)" }
    } finally {
        Pop-Location
    }
}

Invoke-Step 'FE 의존성 설치' "$web/client" { npm ci }
Invoke-Step 'FE 빌드' "$web/client" { npm run build }
Invoke-Step 'BE 빌드 (FE 포함, 테스트 생략)' "$web/server" { ./gradlew.bat clean bootJar -PwithClient }

$jar = Join-Path $web 'server/build/libs/devpbara-server.jar'
Write-Host "완료: $jar" -ForegroundColor Green
Write-Host '실행: powershell -ExecutionPolicy Bypass -File scripts/run.ps1'
