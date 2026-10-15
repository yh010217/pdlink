# DEV-P-BARA 실행 (prod 프로필, T1-13)
#   web/.env 의 값을 환경변수로 읽고 web/server/build/libs/devpbara-server.jar 를 실행한다.
# 실행 (web 폴더 기준):
#   powershell -ExecutionPolicy Bypass -File scripts/run.ps1
# 처음이면: web/.env.example → web/.env 복사 후 값 채우기, MariaDB에 DB·계정 생성 (server/README.md)
$ErrorActionPreference = 'Stop'
$web = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $web '.env'
$jar = Join-Path $web 'server/build/libs/devpbara-server.jar'

if (-not (Test-Path $envFile)) { throw "설정 파일이 없습니다: $envFile  (.env.example 을 복사해서 채우세요)" }
if (-not (Test-Path $jar)) { throw "jar가 없습니다: $jar  (scripts/build.ps1 먼저 실행)" }

Get-Content $envFile -Encoding UTF8 | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq '' -or $line.StartsWith('#')) { return }
    $idx = $line.IndexOf('=')
    if ($idx -lt 1) { return }
    $name = $line.Substring(0, $idx).Trim()
    $value = $line.Substring($idx + 1).Trim()
    [Environment]::SetEnvironmentVariable($name, $value, 'Process')
}

foreach ($required in 'JWT_SECRET', 'FILE_URL_SECRET', 'DB_PASSWORD', 'PUBLIC_BASE_URL', 'STORAGE_ROOT') {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($required))) {
        throw "web/.env 에 $required 값을 채우세요."
    }
}

Write-Host "DEV-P-BARA 시작: $env:PUBLIC_BASE_URL (종료: Ctrl+C)" -ForegroundColor Cyan
& java -jar $jar --spring.profiles.active=prod
