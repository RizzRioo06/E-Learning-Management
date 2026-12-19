# Railway deployment

## Existing portfolio demo

| Item | Value |
|---|---|
| Live application | [Open LearnHub](https://demo-frontend-portfolio-demo.up.railway.app) |
| Backend API | `https://demo-backend-portfolio-demo.up.railway.app/api` |
| Backend readiness | [Health endpoint](https://demo-backend-portfolio-demo.up.railway.app/health) |
| Project / environment | `bubbly-emotion` / `portfolio-demo` |
| Services | `Demo-Frontend`, `Demo-Backend`, `Demo-MySQL` |
| Database | `lms_portfolio_demo`, using Railway private networking |
| Database volume | `/var/lib/mysql` |
| Backend upload volume | `/app/uploads/course-content` |

The demo is separate from the project's `production` environment and from both local Docker environments. It contains fictional records. Public account details and a suggested walkthrough are in the [demo guide](DEMO.md).

## Redeploy the existing demo

The CLI helper explicitly targets the existing portfolio project, environment, and application service IDs. Review those targets before using it from another project or fork. It deploys the current local working tree; pushing to GitHub alone does not update these CLI-uploaded services.

After signing in with `railway login`, run from the repository root:

```sh
sh scripts/railway-redeploy.sh
```

The helper deploys the backend, then the frontend, and runs the verifier. Wait for each release's health checks to pass. It does not reset or redeploy MySQL. Keep infrastructure secrets and volume mounts unchanged during ordinary releases so existing data and uploads survive.

To verify without deploying:

```sh
python3 scripts/verify_deployment.py \
  --frontend https://demo-frontend-portfolio-demo.up.railway.app \
  --backend https://demo-backend-portfolio-demo.up.railway.app
```

The verifier checks readiness, frontend bundles, the compiled API URL, direct sign-in routes, CORS, demo logins, analytics, student records, and role boundaries. It signs in but does not create, delete, or reset records. Changed public demo passwords can cause the baseline check to fail.

## Configure another deployment

Use a separate portfolio/demo environment with three services: MySQL 8, the Spring Boot API, and the React frontend. Full demo administrator access must never share a database with private user records.

### Database

Create `lms_portfolio_demo` on the dedicated MySQL service. The create-only SQL is in [create_portfolio_demo.sql](../backend/database/create_portfolio_demo.sql). The database name matters: the seeder checks the actual connected catalog and refuses other names.

Changing a MySQL initialization variable after its volume exists does not create a new database. Do not import the historical SQL snapshot; JPA entities define the current tables and the demo profile seeds application records.

### Service settings

| Setting | Backend | Frontend |
|---|---|---|
| Root directory | `/backend` | `/frontend` |
| Build | Dockerfile | Dockerfile |
| Custom start command | Leave empty | Leave empty |
| Health check | `/health` | `/health` |
| Health check timeout | 300 seconds | 300 seconds |
| Restart policy | On failure | On failure |
| Replicas | 1 | 1 |
| Volume mount | `/app/uploads/course-content` | None |

The database volume mounts at `/var/lib/mysql`. Both application images listen on the host-provided `PORT`. Configure explicit service settings; the existing demo's CLI uploads exclude the legacy `railway.json` and `railway.toml` compatibility files. Those files remain in the service directories for older integrations.

### Backend variables

Use [backend/railway.env.example](../backend/railway.env.example) as a reference. The following example assumes the database service is named `MySQL`; adjust references to match your service:

```dotenv
SPRING_PROFILES_ACTIVE=demo
SPRING_DATASOURCE_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/lms_portfolio_demo?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
SPRING_DATASOURCE_USERNAME=${{MySQL.MYSQLUSER}}
SPRING_DATASOURCE_PASSWORD=${{MySQL.MYSQLPASSWORD}}
APP_JWT_SECRET=REPLACE_WITH_A_NEW_BASE64_SECRET
APP_FRONTEND_BASE_URL=https://YOUR-FRONTEND.up.railway.app
CORS_ALLOWED_ORIGINS=https://YOUR-FRONTEND.up.railway.app
FILE_UPLOAD_DIR=/app/uploads/course-content
```

Generate a fresh signing key with `openssl rand -base64 48`. Store it only in backend service variables. Set the frontend origin without a trailing slash or path. For multiple allowed origins, use a comma-separated list. The JDBC example targets the private service network; it is not a public database-proxy configuration.

Omit private owner bootstrap and SMTP credentials from the demo. Its Spring profile creates the public accounts and disables outbound email. Private local `.env` files are excluded from Git, Railway uploads, and Docker build contexts.

### Frontend variable

Use [frontend/railway.env.example](../frontend/railway.env.example):

```dotenv
VITE_API_BASE_URL=https://YOUR-BACKEND.up.railway.app/api
```

Use the public HTTPS backend domain, including `/api`. The browser cannot call a private `railway.internal` hostname. This value is compiled into the image; changing it requires a frontend rebuild.

### Deploy and check

1. Confirm the dedicated database exists and its volume is attached.
2. Deploy the backend and wait for `/health` to return HTTP 200 with `status: UP`.
3. Build/deploy the frontend with its API URL, then wait for its health check.
4. Run the verifier with the two public origins.
5. For storage changes, upload one fictional lesson, confirm it opens in the player, and check that it survives a backend redeploy.

## Restore the hosted demo

This procedure is for maintainers restoring the dedicated, disposable hosted dataset. An ordinary redeploy preserves visitor changes; `sh demo.sh reset` affects local Docker only.

Stop the demo backend first. Connect to the dedicated demo MySQL service and explicitly drop/recreate only its disposable database:

```sql
DROP DATABASE lms_portfolio_demo;
CREATE DATABASE lms_portfolio_demo
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

This permanently removes hosted demo records. Never run it against a service with real user data. If visitor uploads must also be discarded, clean the dedicated demo upload volume through your own Railway administrator session. Generate a new backend signing key, redeploy, and verify the baseline logins. No public reset endpoint or automatic reset schedule is configured.

## Troubleshooting

- **Wrong build root:** select `/backend` or `/frontend`, use its Dockerfile, and clear stale build/start overrides.
- **Catalog guard fails:** create and target `lms_portfolio_demo`; do not disable the guard to point at a normal database.
- **Non-empty database without a dataset marker:** use a fresh demo database; do not overwrite unknown records.
- **Frontend build rejects the URL:** set an absolute public API URL ending in `/api` before building.
- **CORS error:** set the exact frontend origin on the backend, then redeploy it.
- **Old UI or API address:** confirm the latest frontend release is serving and refresh the HTML shell.
- **Missing uploads:** check both the backend volume mount and `FILE_UPLOAD_DIR`.
- **Health check failure:** check database connectivity and startup logs; let the host provide `PORT`.
