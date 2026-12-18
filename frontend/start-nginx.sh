#!/bin/sh
set -eu

# Railway and Cloud Run provide PORT at runtime.
PORT=${PORT:-8080}
case "$PORT" in
    ''|*[!0-9]*) echo "PORT must be an integer between 1 and 65535" >&2; exit 1 ;;
esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
    echo "PORT must be an integer between 1 and 65535" >&2
    exit 1
fi
sed -i "s/listen [0-9][0-9]*;/listen ${PORT};/g" /etc/nginx/conf.d/default.conf
nginx -t
exec nginx -g 'daemon off;'
