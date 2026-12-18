#!/bin/sh
set -eu

backend_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo_dir=$(dirname "$backend_dir")
config="$backend_dir/.env.local"

command -v openssl >/dev/null 2>&1 || { echo "OpenSSL is required to generate local credentials." >&2; exit 1; }
docker compose version >/dev/null
docker info >/dev/null 2>&1 || { echo "Start Docker Desktop, then run this command again." >&2; exit 1; }

umask 077
if [ ! -f "$config" ]; then
    : > "$config"
fi
if ! grep -Eq '^[[:space:]]*app\.jwt\.secret[[:space:]]*=[[:space:]]*[^[:space:]]+' "$config"; then
    secret=$(openssl rand -base64 48 | tr -d '\n')
    printf '\napp.jwt.secret=%s\n' "$secret" >> "$config"
fi
if ! grep -Eq '^[[:space:]]*app\.bootstrap-admin\.(email|password)[[:space:]]*=' "$config"; then
    password=$(openssl rand -hex 16)
    printf '\n# Local first-admin setup; ignored once an admin exists.\napp.bootstrap-admin.email=admin@elearn.local\napp.bootstrap-admin.password=%s\n' "$password" >> "$config"
fi
chmod 600 "$config"

docker compose --project-directory "$repo_dir" -f "$repo_dir/docker-compose.yml" up -d --build --wait backend
printf '\nBackend is ready: http://localhost:8080/health\n'
printf 'First-admin credentials are in %s\n' "$config"
