# Backend configuration and security fixes

For Docker startup from the repository root, run `sh backend/run-local.sh`. It builds the backend, starts MySQL, and waits for health checks. First-admin credentials are saved in the ignored `backend/.env.local` file. Stop with `docker compose stop backend mysql`; database and upload volumes are retained.

For Maven commands, run from this directory. Java 17 or later is required.

Spring loads `backend/.env.local` as Java properties. A private JWT secret has been generated locally for this checkout; the file is ignored by Git. On another machine, create it with:

```sh
(umask 077; printf 'app.jwt.secret=%s\n' "$(openssl rand -base64 48)" > .env.local)
```

Add database settings as needed:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/lms_elearn_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=lms_user
spring.datasource.password=YOUR_DATABASE_PASSWORD
app.frontend.base-url=http://localhost:5173
app.cors.allowed-origins=http://localhost:5173
```

`env.example` lists OS environment variables for deployment. Spring does not automatically load an ordinary `.env` file. `PORT` takes precedence over `SERVER_PORT` on hosts such as Railway. Generate a separate JWT secret for each deployment. Empty, weak, and the old example signing key are rejected during startup.

For an empty database, optionally set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (at least 12 characters, at most 72 UTF-8 bytes) before starting the backend. For `.env.local`, use `app.bootstrap-admin.email` and `app.bootstrap-admin.password`. Remove those two settings after setup. Bootstrap does nothing once any admin exists. Further administrator creation requires an authenticated administrator.

```sh
sh ./mvnw test
sh ./mvnw spring-boot:run
```

Tests use an isolated H2 database and a test-only signing key. They cover role isolation when emails overlap, account ownership, password reset and token revocation, draft visibility, quiz answer privacy, progress/certificate integrity, CORS, admin bootstrap, and file traversal. The regression suite was also verified against disposable MySQL 8.

Authorization now uses the signed role and the corresponding account ID together. Students access their own records; instructors manage their own courses and enrolled students' course records; administrators manage the platform. Published course metadata and certificate verification remain public. Quiz answers require course ownership or admin access. Progress must reference the actual enrolled course/module/content, and quizzes require the existing 70% passing threshold before completion awards.

Password hashes are excluded from account JSON. Password-reset links use `app.frontend.base-url`, and reset tokens are locked during consumption to prevent concurrent reuse. Password or email changes invalidate existing login tokens. Existing tokens from before these changes require signing in again.

Uploads are restricted to supported lesson file extensions and the configured upload directory. Traversal and symbolic-link escapes are rejected. UUID media URLs remain public to preserve the current video/document player, which does not attach a bearer token to media requests. Anyone with a media URL can fetch that file; private media delivery would require a separate frontend/API change.

The existing UI layout and styles are preserved; frontend deployment wiring uses the configured API URL. The application was smoke-tested against a disposable database; an existing deployment's data was not modified. Configure real SMTP credentials separately to send password-reset emails.

## Administrator access levels

Administrator records accept `ALL`, `CONTENT_MANAGER`, `USER_MANAGER`, and `READ_ONLY`. Full administrators manage access levels. Content managers can change courses, categories, modules, lessons/uploads, and quizzes; user managers can change students, instructors, and enrollments. Limited administrators can read platform records and analytics, but cannot inspect or change administrator accounts. Read-only administrators cannot perform writes. The JWT filter loads the current scope from the database on each request, so scope changes apply to existing tokens immediately. Unrecognized stored scopes are treated as read-only; legacy blank scopes preserve the existing full-admin behavior. The service validates new scope values and locks administrator records while preventing deletion or demotion of the last full administrator.

Authenticated instructors can create course categories through `POST /api/categories`. Names are trimmed, normalized, limited to 100 characters, and matched without case sensitivity against existing names. The create endpoint ignores client-supplied IDs and never changes an existing category. Category updates and deletion remain administrator operations, subject to administrator scope enforcement.
