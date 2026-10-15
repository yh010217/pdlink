#!/usr/bin/env sh
# DEV-P-BARA 실행 (Linux 서버 이전용, T1-13). Windows는 run.ps1 사용.
#   web/.env 를 환경변수로 읽고 prod 프로필로 실행. 빌드는 Windows에서 만든 jar를 복사해도 된다 (OS 무관).
# 실행 (web 폴더 기준): sh scripts/run.sh
set -eu
WEB_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$WEB_DIR/.env"
JAR="$WEB_DIR/server/build/libs/devpbara-server.jar"

[ -f "$ENV_FILE" ] || { echo "설정 파일이 없습니다: $ENV_FILE (.env.example 복사)"; exit 1; }
[ -f "$JAR" ] || { echo "jar가 없습니다: $JAR"; exit 1; }

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

exec java -jar "$JAR" --spring.profiles.active=prod
