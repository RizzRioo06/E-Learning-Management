# Railway redeploy — portfolio demo

The hosted instance is now configured: see [RAILWAY_LIVE.md](RAILWAY_LIVE.md). For that instance, use `sh scripts/railway-redeploy.sh`; the steps below explain setup and migration for another deployment.

Deploy three services in a **separate portfolio/demo Railway project or environment**: MySQL, the Spring Boot backend, and the existing React frontend. The public admin has full permissions, so this database must contain fictional demo records only. Existing development data and private admin credentials stay separate.

## 1. Push the prepared code

Push these local changes to the GitHub branch connected to Railway. Verify that the deployment shows the new commit SHA. Redeploying an older commit does not include these fixes.

The private files `backend/.env.local` and `backend/.env.demo.local` are ignored by Git and excluded from Docker build contexts. Do not upload them to Railway. Railway gets its own variables and a fresh signing key.

## 2. Prepare a separate MySQL database

Add a new Railway **MySQL** service for the demo and keep its database volume attached. Leave the existing non-demo MySQL service untouched. No public HTTP domain is needed for MySQL; the backend uses private networking.

On the new demo MySQL service, run [backend/database/create_portfolio_demo.sql](backend/database/create_portfolio_demo.sql) with administrative database access:

```sql
CREATE DATABASE IF NOT EXISTS lms_portfolio_demo
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Use Railway's connection information with a MySQL client to run this once. The backend's referenced database user needs access to this database. The standard Railway MySQL template supplies `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, and `MYSQLPASSWORD`; use the service's actual values/references.

**The database name must be `lms_portfolio_demo`.** The demo seeder checks the actual connected catalog and refuses any other database. Pointing it at Railway's default `railway` database will fail startup intentionally. Changing a MySQL initialization variable after its volume already exists does not create a new database; the create-only SQL above does.

Do not import the legacy `lms_schema.sql`; Hibernate creates the current tables, and the demo profile seeds them transactionally.

## 3. Configure backend and frontend services

Connect the correct GitHub repository to two separate services. Set these values in each service's Railway settings:

| Setting | Backend | Frontend |
|---|---|---|
| Root Directory | `/backend` | `/frontend` |
| Build | Auto-detected `Dockerfile` | Auto-detected `Dockerfile` |
| Start Command | Leave empty | Leave empty |
| HTTP health check | `/health` | `/health` |
| Health check timeout | 300 seconds | 300 seconds |
| Restart policy | On Failure | On Failure |
| Replicas | 1 | 1 |
| Persistent volume mount | `/app/uploads/course-content` | None |

Attach the backend upload volume before opening the demo to visitors. Database records, seed state, and uploaded lessons should survive redeploys. The API returns healthy only after startup and seeding finish. Both images listen on Railway's `PORT`.

Generate public HTTPS domains for the backend and frontend. Copy those two domains into the variables below. Preconfigure the services and variables before triggering builds; the frontend intentionally fails its build if the backend API URL is missing or invalid.

### Backend variables

Use [backend/railway.env.example](backend/railway.env.example) in the Variables Raw Editor, replacing the placeholders. These examples assume the new database service is named `MySQL`; change the reference name if yours differs.

```dotenv
SPRING_PROFILES_ACTIVE=demo
SPRING_DATASOURCE_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/lms_portfolio_demo?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
SPRING_DATASOURCE_USERNAME=${{MySQL.MYSQLUSER}}
SPRING_DATASOURCE_PASSWORD=${{MySQL.MYSQLPASSWORD}}
APP_JWT_SECRET=PASTE_A_NEW_BASE64_SECRET
APP_FRONTEND_BASE_URL=https://YOUR-FRONTEND.up.railway.app
CORS_ALLOWED_ORIGINS=https://YOUR-FRONTEND.up.railway.app
FILE_UPLOAD_DIR=/app/uploads/course-content
RAILWAY_HEALTHCHECK_TIMEOUT_SEC=300
```

Generate the private signing key locally:

```sh
openssl rand -base64 48
```

Paste the output into `APP_JWT_SECRET` on the **backend only**. Keep it stable across ordinary redeploys. The JDBC example is for Railway's encrypted private network; do not replace the private host with a public TCP proxy while leaving these connection settings unchanged.

Set each frontend origin to its actual `https://host` value, without a trailing slash or path. For multiple frontend origins, separate `CORS_ALLOWED_ORIGINS` values with commas. Omit private owner bootstrap variables and SMTP credentials; the demo creates its own public accounts and disables email delivery.

### Frontend variable

Use [frontend/railway.env.example](frontend/railway.env.example):

```dotenv
VITE_API_BASE_URL=https://YOUR-BACKEND.up.railway.app/api
```

This is the **public backend domain**, including `/api`. The browser cannot access `*.railway.internal`. No database credentials or signing keys belong in the frontend.

The URL is compiled into the frontend image. Changing it requires rebuilding and redeploying the frontend. Media downloads, authentication, and API calls all use this configured address; the old Cloud Run upload host is no longer used.

### Existing Railway config files

The repository retains its matching legacy `railway.json`/`railway.toml` files for existing services. The instructions above use Dockerfile detection and explicit Railway service settings, so new services do not depend on those files.

Railway's current documentation deprecates these legacy config files and states that new services cannot opt in; existing file support ends **2027-01-01**. Configure the listed settings in the dashboard and clear any legacy Config File path when migrating an existing service. If you later manage the project as code, import its existing resources with Railway's current IaC workflow before applying a plan; do not apply a new project definition over an existing environment blindly.

## 4. Redeploy in order

1. Wait for the demo MySQL service to be healthy and confirm `lms_portfolio_demo` exists.
2. Deploy the backend from the new commit. Its first start creates the sample data; wait for `/health` to return `200` and `"status":"UP"`.
3. Build and deploy the frontend with the public API URL configured.
4. Open the frontend in a fresh browser session, or sign out of the previous session before switching roles.

| Role | Login path on your frontend | Email | Password |
|---|---|---|---|
| Full admin | `/admin/login` | `admin@demo.learnhub.test` | `LearnHubDemo123!` |
| Teacher | `/instructor/signin` | `teacher@demo.learnhub.test` | `LearnHubDemo123!` |
| Student | `/student/signin` | `student@demo.learnhub.test` | `LearnHubDemo123!` |

A redeploy preserves existing demo edits and credentials. It does not overwrite a demo account's changed password or recreate records deleted by a visitor. The public passwords above apply to the fresh/reset dataset.

## 5. Verify the live deployment

From this repository, with Python 3 installed:

```sh
python3 scripts/verify_deployment.py \
  --frontend https://YOUR-FRONTEND.up.railway.app \
  --backend https://YOUR-BACKEND.up.railway.app
```

The verifier checks health, frontend bundles and their configured API URL, direct login-page routes, CORS, all three demo logins, student access restrictions, and admin/teacher analytics. It signs in but does not create, delete, or reset records. If visitors changed the public passwords, reset the demo before running the baseline check.

Also test one instructor upload and play/download it from the student course player. Redeploy the backend and confirm the upload remains available; this verifies the volume is mounted correctly.

## 6. Reset the hosted demo only when needed

`sh demo.sh reset` resets **local Docker only**. It does not reset Railway.

For a hosted reset, stop the demo backend first. On the dedicated demo MySQL service, explicitly drop and recreate only the `lms_portfolio_demo` database:

```sql
DROP DATABASE lms_portfolio_demo;
CREATE DATABASE lms_portfolio_demo
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Clear the demo upload volume if you also want to discard visitor uploads. Generate a new `APP_JWT_SECRET` and redeploy the backend, then verify the three baseline logins. Never run the reset SQL against a service holding real users. No public reset endpoint or automatic reset schedule is enabled.

## Troubleshooting

- **Railpack builds the repository root:** set the service Root Directory to `/backend` or `/frontend`; each contains its own Dockerfile. Remove stale build/start overrides.
- **Demo catalog guard fails:** create `lms_portfolio_demo` and point the JDBC URL at it. Do not disable the guard or aim it at existing non-demo data.
- **Non-empty database without seed marker:** this is an existing/imported database, not a fresh demo. Use a new demo database; reset only if its records are disposable.
- **Frontend build rejects the API URL:** configure an absolute HTTP(S) backend URL ending in `/api` before building.
- **CORS rejection:** backend origins must match the frontend's exact HTTPS origin. Redeploy the backend after updating them.
- **Login/media calls go to the old host:** confirm the new commit deployed, rebuild the frontend with the correct URL, and refresh its HTML shell.
- **Uploads disappear:** verify the backend volume mount and `FILE_UPLOAD_DIR` are both `/app/uploads/course-content`.
- **Health checks fail:** leave custom Start Command empty, use `/health`, and let Railway supply `PORT`. Check backend logs for database/seed errors.

## Official references

Checked against Railway documentation on 2026-12-18: [monorepo service roots](https://docs.railway.com/deployments/monorepo), [Dockerfiles and build arguments](https://docs.railway.com/builds/dockerfiles), [MySQL references](https://docs.railway.com/databases/mysql), [private networking](https://docs.railway.com/networking/private-networking), [volumes](https://docs.railway.com/volumes), [health checks](https://docs.railway.com/deployments/healthchecks), and [legacy config migration](https://docs.railway.com/infrastructure-as-code).
