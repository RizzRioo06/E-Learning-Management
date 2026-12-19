# Local setup

Choose the seeded portfolio demo for a quick walkthrough, or the normal development environment for a separate database and private administrator account.

## Requirements

- Docker Desktop with Docker Compose for either Docker setup.
- Git to clone the repository.
- Node.js 22.12 or newer and npm for frontend development outside Docker.
- Java 17 and the included Maven wrapper for running the API outside Docker.

Run commands from the repository root unless shown otherwise. On Windows, use the Maven wrapper `mvnw.cmd`; run the shell launchers through WSL or Git Bash with Docker Desktop integration.

## Seeded demo

```sh
sh demo.sh start
```

Open [http://localhost:5174](http://localhost:5174). Docker supplies Java, Maven, Node, and MySQL. The first build downloads dependencies and waits for service health checks. See [demo accounts and walkthrough](DEMO.md).

For live reload, keep the Docker demo running and open another terminal:

```sh
cd frontend
npm ci
npm run dev:demo
```

Open [http://localhost:5173](http://localhost:5173). The `demo` Vite mode uses `frontend/.env.demo` and the API on port 8082.

## Normal development environment

The normal backend and MySQL database are separate from the seeded demo:

```sh
sh backend/run-local.sh
```

The launcher starts the backend and database, waits for health, and generates missing private JWT/first-admin settings in the ignored `backend/.env.local`. Existing settings and administrator records are retained. Check [http://localhost:8080/health](http://localhost:8080/health).

Start the frontend in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

The checked-in development configuration targets `http://localhost:8080/api`. An ignored `frontend/.env.development.local` takes precedence; remove or adjust that override when switching between normal and demo backends. After changing environment configuration, restart the Vite server.

Stop the normal Docker services without deleting records:

```sh
docker compose stop backend mysql
```

## Run Spring Boot without a backend container

Start MySQL with `docker compose up -d mysql`. If a Docker backend is already using port 8080, stop it before starting Maven.

Create `backend/.env.local` as Java properties, preserving any settings the launcher already generated. Use a freshly generated value from `openssl rand -base64 48` for `app.jwt.secret`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/lms_elearn_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=lms_user
spring.datasource.password=lms_password
app.jwt.secret=REPLACE_WITH_A_NEW_BASE64_SECRET
app.frontend.base-url=http://localhost:5173
app.cors.allowed-origins=http://localhost:5173
server.port=8080
```

The database credentials above are the local Compose defaults. For first-admin setup in an empty database, add `app.bootstrap-admin.email` and `app.bootstrap-admin.password`; the password must have at least 12 characters and no more than 72 UTF-8 bytes. Bootstrap does nothing once an administrator exists.

```sh
cd backend
sh mvnw spring-boot:run
```

On Windows, run `.\mvnw.cmd spring-boot:run` from `backend`. The working directory matters because the default Spring profile imports `.env.local` relative to it. OS environment-variable equivalents are listed in [backend/env.example](../backend/env.example); Spring does not automatically load an ordinary `.env` file.

Hibernate manages the current schema from JPA entities. The SQL file under `backend/database/legacy/` is a historical, destructive reference, not an initialization command.

## Local addresses

| Environment | Frontend | API | MySQL |
|---|---|---|---|
| Seeded Docker demo | `http://localhost:5174` | `http://localhost:8082/api` | Internal to Docker |
| Vite against demo | `http://localhost:5173` | `http://localhost:8082/api` | Internal to Docker |
| Normal development | `http://localhost:5173` | `http://localhost:8080/api` | `127.0.0.1:3306` |

The normal Compose file also has an optional phpMyAdmin service on port 8081. Start it explicitly with `docker compose up -d phpmyadmin` only when needed.

## Troubleshooting

- **API connection error:** check the backend health endpoint and the frontend's effective `VITE_API_BASE_URL`. Normal and demo APIs use different ports.
- **CORS rejection:** the API's `app.cors.allowed-origins` must include the frontend's exact origin. `app.frontend.base-url` also determines reset-link destinations.
- **Private configuration not loaded:** run Maven from `backend`, or set that directory as the IDE run working directory.
- **MySQL access denied:** compare your private configuration with the selected Compose database. The normal local defaults are `lms_user` / `lms_password`.
- **Port already in use:** stop the relevant local service or configure another port. Preserve existing database/upload volumes.
- **Reset email missing:** SMTP credentials are required outside the demo. Demo email delivery is disabled intentionally.

See [contributing](CONTRIBUTING.md) for tests and production build checks.
