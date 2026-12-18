#!/bin/sh
set -eu
repo_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
config="$repo_dir/backend/.env.demo.local"
action=${1:-start}
case "$action" in
    start|reset|stop|status) ;;
    *) echo "Usage: sh demo.sh [start|reset|stop|status]" >&2; exit 1 ;;
esac
command -v openssl >/dev/null 2>&1 || { echo "OpenSSL is required." >&2; exit 1; }
docker compose version >/dev/null
docker info >/dev/null 2>&1 || { echo "Start Docker Desktop and try again." >&2; exit 1; }

compose() {
    docker compose --project-directory "$repo_dir" --env-file "$config" -p elearning-portfolio-demo -f "$repo_dir/compose.demo.yaml" "$@"
}
new_config() {
    umask 077
    config_temp=$(mktemp "$repo_dir/backend/.env.demo.local.XXXXXX")
    {
        printf '# Private infrastructure keys for the disposable demo only.\n'
        printf 'DEMO_JWT_SECRET=%s\n' "$(openssl rand -base64 48 | tr -d '\n')"
        printf 'DEMO_MYSQL_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)"
        printf 'DEMO_MYSQL_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    } > "$config_temp"
    chmod 600 "$config_temp"
    mv "$config_temp" "$config"
}
if [ ! -f "$config" ]; then
    if [ "$action" = stop ] || [ "$action" = status ]; then
        echo "Demo has not been configured. Run: sh demo.sh start"
        exit 0
    fi
    new_config
fi
if [ "$action" = reset ]; then
    # This fixed project and compose file contain ONLY the disposable demo volumes.
    compose down --volumes --remove-orphans
    new_config
fi
case "$action" in
    start|reset)
        compose up -d --build --wait
        printf '\nPortfolio demo: http://localhost:5174\n'
        printf 'Admin: admin@demo.learnhub.test\nTeacher: teacher@demo.learnhub.test\nStudent: student@demo.learnhub.test\n'
        printf 'Demo password for all three: LearnHubDemo123!\n'
        ;;
    stop) compose stop ;;
    status) compose ps ;;
esac
