#!/bin/sh
set -eu
repo_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repo_dir"
command -v railway >/dev/null 2>&1 || { echo 'Install the CLI first: npm install -g @railway/cli' >&2; exit 1; }
railway whoami >/dev/null
project_id=210c8784-5d2b-414c-b305-b66e51b8cfb8
environment_id=883a5f27-a1ff-49cb-ad2b-b216919e202c
# Explicit IDs keep this command scoped to the portfolio demo even if another project is linked.
railway up --project "$project_id" --environment "$environment_id" --service f8e39b56-31ad-4300-ab71-4eecf40328a1 --message 'Portfolio demo backend redeploy'
railway up --project "$project_id" --environment "$environment_id" --service 863fa7a5-1a69-4ec3-9550-391c054316ba --message 'Portfolio demo frontend redeploy'
python3 scripts/verify_deployment.py \
    --frontend https://demo-frontend-portfolio-demo.up.railway.app \
    --backend https://demo-backend-portfolio-demo.up.railway.app
