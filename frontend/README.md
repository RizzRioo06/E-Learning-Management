# LearnHub frontend

React application for the student, instructor, and administrator workspaces. Uses JavaScript, Vite, React Router, Axios, Bootstrap, and custom CSS.

See the [project overview](../README.md), [local setup](../docs/LOCAL_SETUP.md), and [architecture](../docs/ARCHITECTURE.md) for the full application.

## Development

With the seeded Docker demo already running, use:

```sh
npm ci
npm run dev:demo
```

Open `http://localhost:5173`; this mode calls the demo API on port 8082. Use `npm run dev` for the normal API on port 8080. Ignored local environment overrides take precedence over checked-in defaults.

## Checks and build

```sh
npm test
npm run lint
VITE_API_BASE_URL=http://localhost:8082/api npm run build
```

Use the actual public backend URL for a hosted build. Production requires an explicit `VITE_API_BASE_URL` ending in `/api`. The Docker image runs frontend tests, builds assets, and serves them with Nginx.

## Source layout

- `src/main.jsx`: route definitions and application providers.
- `src/pages/`: student, instructor, administrator, and account pages.
- `src/components/`: shared controls, editors, dialogs, and analytics.
- `src/api/` and `src/services/`: configured HTTP client and API functions.
- `src/styles/` and `src/pages/styles/`: shared and page-scoped styles.
- `src/hooks/` and `src/utils/`: shared behavior and pure helpers.
- `tests/`: Node test-runner suites for frontend helpers and configuration.

The course player is used by students, despite its historical location under `pages/instructors/`.
