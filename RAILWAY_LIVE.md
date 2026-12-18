# Live Railway portfolio demo

**Open the demo:** https://demo-frontend-portfolio-demo.up.railway.app

| Role | Sign-in page | Email |
|---|---|---|
| Full admin | https://demo-frontend-portfolio-demo.up.railway.app/admin/login | `admin@demo.learnhub.test` |
| Teacher | https://demo-frontend-portfolio-demo.up.railway.app/instructor/signin | `teacher@demo.learnhub.test` |
| Student | https://demo-frontend-portfolio-demo.up.railway.app/student/signin | `student@demo.learnhub.test` |

**Public demo password for all three:** `LearnHubDemo123!`

Use this live URL and the public demo credentials in the portfolio. Sign out before switching roles. The database contains fictional records only; the admin has full management permissions.

## Deployment details

| Item | Value |
|---|---|
| Railway project | `bubbly-emotion` |
| Environment | `portfolio-demo` |
| Frontend service | `Demo-Frontend` |
| Backend service | `Demo-Backend` |
| Database service | `Demo-MySQL` — official `mysql:8.0` image |
| Backend API | https://demo-backend-portfolio-demo.up.railway.app/api |
| Backend readiness | https://demo-backend-portfolio-demo.up.railway.app/health |
| Database | `lms_portfolio_demo`, private Railway networking |
| Database volume mount | `/var/lib/mysql` |
| Backend upload volume mount | `/app/uploads/course-content` |

The existing `production` environment was left separate. The local database, local owner credentials, and local Docker demo are separate from this hosted environment as well.

Hosted checks passed for both health endpoints, the production frontend bundles, CORS, all three role logins, admin/teacher analytics, student records, and an upload surviving a confirmed backend restart.

Database passwords and the signing key were generated privately and stored as Railway service variables. They are not in this repository. The demo profile disables outbound email and seeds once; normal restarts and redeploys preserve edits and uploads.

## Redeploy from this terminal

From the repository root:

```sh
sh scripts/railway-redeploy.sh
```

The helper explicitly targets this project/environment and the two app services by ID, deploys the backend and frontend, and runs the live verification script. It does not reset or redeploy MySQL. Railway CLI login is required; use `railway login` if the terminal is signed out.

This release was uploaded directly from the local working tree with `railway up`. Its source changes are backed up on the Git branch `codex/portfolio-demo-ui-backend`. The two demo app services currently receive releases through CLI uploads, rather than automatic GitHub deployments.

## Verify without redeploying

```sh
python3 scripts/verify_deployment.py \
  --frontend https://demo-frontend-portfolio-demo.up.railway.app \
  --backend https://demo-backend-portfolio-demo.up.railway.app
```

The check signs in using the baseline public demo accounts but does not modify records. It fails if a visitor has changed those passwords; the hosted reset instructions are in [RAILWAY_DEPLOY.md](RAILWAY_DEPLOY.md).

`sh demo.sh reset` affects local Docker only. For the hosted environment, follow the explicit hosted reset procedure in the Railway guide. There is no public HTTP reset endpoint or automatic reset schedule.

## Latest verified release — 18 December 2026

- Backend deployment: `6acaef1d-170d-4139-852d-7afc82bc37cb`
- Frontend deployment: `93c3f7c0-c04f-4f32-99ba-a9e590399cc5`

This release includes the updated workspace theme, shared search and pagination, administrator access scopes, visible course/module headings, consistent course-editor controls, thumbnail preview/replace/remove, instructor-created categories, and lesson-type editing fixes. Both Railway deployments passed their health checks.

Live verification confirmed the current editor/course bundles, configured API URL, CORS, all three demo logins, analytics and role boundaries, course 3 and its module lessons, and instructor category-name validation. No records were created, deleted, or reset during these release checks. Existing database records and upload volumes were preserved.

The release was uploaded from the local working tree using the CLI. These deployment IDs identify the hosted release. The corresponding source changes are on `codex/portfolio-demo-ui-backend`; merging that branch is a separate action.

## Optional cleanup from deployment verification

A temporary instructor course was created to verify hosted uploads and persistence, then removed. Its unused text file contains only `Deployment volume verification.` and is no longer referenced by any lesson.

Railway's CLI explicitly blocks **agents** from deleting volume files. A human can remove this one file by running the following in their own terminal:

```sh
railway volume \
  --project 210c8784-5d2b-414c-b305-b66e51b8cfb8 \
  --environment portfolio-demo \
  --service Demo-Backend \
  files --volume 2e4dae90-55ea-4422-abc8-fe4dd63c0787 \
  delete /reading/1af84af2-540d-45bc-b618-b5bac044147c.txt --yes
```

This cleanup is optional for app operation and targets only the identified test file in the demo upload volume.
