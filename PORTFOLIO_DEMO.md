# LearnHub portfolio demo

This is a disposable sandbox with full administrator access and entirely fictional data. The normal development database and private owner account are separate.

**Hosted demo:** https://demo-frontend-portfolio-demo.up.railway.app — see [live login links and CLI redeploy details](RAILWAY_LIVE.md). The public credentials below also apply to the hosted baseline dataset.

## Start locally

With Docker Desktop running, execute from the repository root:

```sh
sh demo.sh start
```

The first build downloads dependencies and waits for MySQL, the seeded API, and the frontend to become healthy. Subsequent starts reuse the existing data. Java, Maven, and Node are supplied by Docker.

**Open: http://localhost:5174**

| Role | Email | Password | Local login page |
|---|---|---|---|
| Admin — full access | `admin@demo.learnhub.test` | `LearnHubDemo123!` | http://localhost:5174/admin/login |
| Teacher | `teacher@demo.learnhub.test` | `LearnHubDemo123!` | http://localhost:5174/instructor/signin |
| Student | `student@demo.learnhub.test` | `LearnHubDemo123!` | http://localhost:5174/student/signin |

These credentials are deliberately public for the demo only. The teacher appears as **Jordan Reed**, and the student appears as **Alex Morgan**. All sample people are fictional. Sign out before switching roles, since the existing frontend stores authentication in the browser.

### Edit the UI with live reload

Keep the Docker demo running, then start the Vite UI against its seeded backend:

```sh
cd frontend
npm install
npm run dev:demo
```

Open http://localhost:5173. This mode uses `frontend/.env.demo` to connect to the demo API at http://localhost:8082/api. The demo backend permits the local UI origins on ports 5173 and 5174. The normal development configuration still targets the separate backend on port 8080.

An ignored `frontend/.env.development.local` can also select the demo API for an existing `npm run dev` session. Set `VITE_API_BASE_URL=http://localhost:8082/api` there; remove that override when returning to the normal backend on port 8080. Vite reloads its environment configuration when this file changes.

## Suggested recruiter walkthrough

1. **Browse as a guest.** Explore three published courses and their categories. The draft course is visible to its teacher and administrators.
2. **Sign in as the student.** Continue *Web Foundations*, view the completed *SQL for Everyday Questions* course and its certificate/badge, or enroll in *Spring Boot API Essentials*. Finish readings and pass the quizzes to earn completion awards.
3. **Sign in as the teacher.** Inspect enrolled learners and analytics, edit owned course/module/quiz content, and publish the *Testing Spring Applications* draft.
4. **Sign in as the admin.** Explore users, courses, and platform analytics. The account has real create/update/delete permissions, including administrator management. Changes affect this sandbox and can be reset.

The seed contains one administrator, two teachers, eight students, three categories, four courses (one draft), eight modules, sixteen reading/quiz contents, eight quizzes, fourteen enrollments, five completed enrollments, five certificates, and five earned badges. Quiz scores and progress are created through the same services used by the API. The readings are self-contained and thumbnails are embedded, so the sample lessons do not depend on external media URLs.

## Stop, inspect, or reset

```sh
sh demo.sh status
sh demo.sh stop
sh demo.sh start
```

Stopping or restarting preserves edits, accounts, database records, and uploads. Seeding happens once per fresh demo database; it does not silently restore deleted accounts or reset passwords.

To discard **all demo changes** and restore the original accounts and dataset:

```sh
sh demo.sh reset
```

Reset removes only the fixed `elearning-portfolio-demo` Compose project's database/upload volumes, regenerates its infrastructure secrets, then starts and seeds a fresh sandbox. It leaves the normal `docker-compose.yml` project's database, uploads, and `backend/.env.local` untouched. Previously issued demo login tokens stop working; sign in again after resetting. There is no public HTTP reset endpoint and no automatic reset schedule.

## Isolation and configuration

- Demo frontend: `http://localhost:5174`; demo API: `http://localhost:8082`.
- Normal development remains on frontend port 5173 and API port 8080.
- Demo MySQL is not published on a host port. Its database is `lms_portfolio_demo` in a separate container and named volume.
- `backend/.env.demo.local` holds randomly generated database passwords and the demo JWT signing key. It is ignored by Git and excluded from Docker build contexts. Public login passwords are BCrypt-hashed in the database.
- The Spring `demo` profile enables the seeder and disables outbound email delivery. It excludes the private admin bootstrap and local owner config import.
- The seeder checks the actual connected database catalog and refuses other database names. It also refuses an existing non-empty database without its dataset marker. Seed records and the marker commit in one transaction.
- Full admin access means visitors can change/delete the public accounts. Restore them with `sh demo.sh reset`. This environment must contain sample data only.

## Add it to a portfolio

These localhost links work only on this computer. Before sharing with recruiters, deploy the demo to its own database and app services, set `SPRING_PROFILES_ACTIVE=demo`, provide a fresh private `APP_JWT_SECRET`, and point `SPRING_DATASOURCE_*` to a new database named `lms_portfolio_demo`.

Set `APP_FRONTEND_BASE_URL` and `CORS_ALLOWED_ORIGINS` to the public frontend URL. Build the existing frontend with `VITE_API_BASE_URL=https://YOUR-DEMO-API/api`. Configure persistent uploads if recruiters should test uploaded lessons. Keep email delivery disabled for the sandbox.

In the portfolio, publish the live demo link, the three demo login emails/password above, and the suggested walkthrough. Never publish the infrastructure secrets or private owner credentials. Choose the reset schedule once hosting is selected; this local setup does not deploy or schedule anything publicly.

The existing UI layout and styles are preserved. Deployment wiring uses the configured API address for authentication, data, and uploaded media. For Railway service settings and redeploy steps, see [RAILWAY_DEPLOY.md](RAILWAY_DEPLOY.md).

## Administrator access choices

The Admins screen offers Full administrator, Content manager, User manager, and Read-only access when creating or editing an administrator. Full administrator is the default. Limited accounts cannot change administrator accounts or grant themselves full access. The last full administrator cannot be deleted or downgraded; create another full administrator before changing that account's access. These choices are enforced by the backend, and apply to existing sessions immediately. A restricted action also refreshes the UI's cached access level.

Search a record list with its Search button or Enter; Clear restores the full collection. Pagination operates after filtering, includes page-size choices, and clamps to a valid page after records are removed. Course, module, achievement, and dialog collections use the same controls. The overview shows current API totals and completion ratios, with a Refresh action and a time of last successful refresh. It does not display invented historical growth figures.
