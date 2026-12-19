# LearnHub

A learning management system for students, instructors, and administrators. Create courses, work through lessons and quizzes, track progress, and earn completion certificates.

**[Open the live demo](https://demo-frontend-portfolio-demo.up.railway.app)** · [Demo walkthrough](docs/DEMO.md) · [Local setup](docs/LOCAL_SETUP.md) · [Documentation](docs/README.md)

LearnHub began as a team software engineering project. This fork contains the portfolio release, including deployment improvements, backend permission checks, and an updated interface. The current release is on [`codex/portfolio-demo-ui-backend`](https://github.com/RizzRioo06/E-Learning-Management/tree/codex/portfolio-demo-ui-backend); the original team repository is [Nadizeya/E-Learning-Management](https://github.com/Nadizeya/E-Learning-Management).

## Try the demo

| Workspace | Email | Password |
|---|---|---|
| [Student](https://demo-frontend-portfolio-demo.up.railway.app/student/signin) | `student@demo.learnhub.test` | `LearnHubDemo123!` |
| [Instructor](https://demo-frontend-portfolio-demo.up.railway.app/instructor/signin) | `teacher@demo.learnhub.test` | `LearnHubDemo123!` |
| [Administrator](https://demo-frontend-portfolio-demo.up.railway.app/admin/login) | `admin@demo.learnhub.test` | `LearnHubDemo123!` |

These accounts use fictional data in a shared demo environment. The administrator can change demo records. Sign out before switching roles; avoid entering personal information. Password-reset email is disabled in the demo.

A short walkthrough: browse the catalog, continue a course as the student, inspect course authoring as the instructor, then explore the administrator overview. See the [demo guide](docs/DEMO.md) for details and reset behavior.

## Features

- **Course authoring:** draft and publish courses, organize modules and lessons, choose or create categories, and manage thumbnails.
- **Lesson delivery:** reading content, uploaded documents and videos, external video links, and quizzes.
- **Enrollment and progress:** enroll in published courses and save completed lessons across sessions.
- **Assessments and awards:** server-scored quizzes, completion badges, certificate PDFs, and public certificate verification. Completion awards require all lessons and passing quiz results.
- **Administration:** manage accounts, courses, and enrollments with full administrator, content manager, user manager, or read-only access.
- **Shared workspaces:** searchable and paginated lists, responsive layouts, keyboard-accessible dialogs, and statistics calculated from stored records.

## Run locally

The quickest route uses Docker Desktop and the isolated seeded demo:

```sh
git clone --branch codex/portfolio-demo-ui-backend https://github.com/RizzRioo06/E-Learning-Management.git
cd E-Learning-Management
sh demo.sh start
```

Open [http://localhost:5174](http://localhost:5174) and use the demo accounts above. The launcher builds the frontend and API, starts MySQL, and waits for health checks. Subsequent starts retain existing data and uploads.

For frontend development with live reload, keep the demo running and use another terminal:

```sh
cd frontend
npm ci
npm run dev:demo
```

Open [http://localhost:5173](http://localhost:5173). This development mode connects to the separate demo API on port 8082. See [local setup](docs/LOCAL_SETUP.md) for the normal development database, Java/Maven setup, and troubleshooting.

## Technology

| Layer | Stack |
|---|---|
| Frontend | React 19, JavaScript, Vite 7, React Router 6, Axios, Bootstrap 5, custom CSS |
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA/Hibernate, Maven |
| Data and authentication | MySQL 8, JWT bearer tokens, BCrypt password hashing |
| Testing | JUnit 5, Spring Boot Test, MockMvc, H2, Node's built-in test runner, ESLint |
| Deployment | Docker, Railway, Nginx, persistent database and lesson-upload volumes |

## Architecture

```mermaid
flowchart LR
    UI[React browser application] -->|HTTPS REST and JWT| API[Spring Boot API]
    Nginx[Nginx frontend service] -->|Static assets| UI
    API -->|JPA / JDBC| DB[(MySQL)]
    API --> Uploads[(Persistent lesson files)]
```

The API follows controller, service, and repository layers. Authorization and completion rules are checked on the server. Read the [architecture guide](docs/ARCHITECTURE.md) for the main data relationships and tradeoffs.

## Checks

From the repository root:

```sh
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend run lint
```

Run backend tests from `backend`:

```sh
cd backend
sh mvnw test
```

The regression suites cover permissions, completion rules, demo seeding, file handling, pagination, and API configuration. Backend tests use an isolated H2 database. Build and live-deployment checks are documented in [contributing](docs/CONTRIBUTING.md) and [Railway deployment](docs/RAILWAY.md).

## Current scope

This is a portfolio demonstration. Lists currently paginate in the browser, uploaded media is accessible by URL, and login tokens are stored in localStorage. The shared hosted demo has no automatic reset schedule. Broader browser/accessibility testing, private media delivery, server-side pagination, and dedicated privacy/terms pages remain future work.

## Project layout

```text
backend/       Spring Boot API, tests, Maven wrapper, and database reference files
frontend/      React application, shared components, styles, and tests
docs/          Setup, demo walkthrough, architecture, API, security, and deployment guides
scripts/       Railway redeploy and live verification helpers
compose.demo.yaml   Isolated portfolio demo
docker-compose.yml  Normal local backend and database
```

## Team and attribution

| Team member | Role |
|---|---|
| Nadi Zeya | Project management |
| Kyaw Hmue San | Development lead |
| Hein Htut Aung | Data analyst |
| Nang Shwe Sin | Frontend developer |
| Min Thein Kyaw | Backend developer |
| Aung Kyaw Soe | QA lead |

The original application was a team effort. The portfolio work extends that foundation with interface, integration, reliability, and deployment improvements.

## License

[MIT](LICENSE) — copyright remains with the E-Learning Management System contributors.
