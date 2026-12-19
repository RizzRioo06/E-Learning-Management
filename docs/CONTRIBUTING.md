# Contributing

Keep changes on a feature branch and describe what changes for the user. Preserve the original team's attribution and MIT license.

## Before opening a pull request

1. Check `git status` and exclude private configuration, uploads, database contents, and generated builds.
2. Make focused changes and update documentation when routes, setup, or behavior change.
3. Run the relevant checks below. Report any remaining warnings or checks you could not run.
4. Open a pull request to the intended repository and branch. Pushing a feature branch does not merge it into `main` or redeploy Railway.

## Checks

From the repository root:

```sh
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend run lint
VITE_API_BASE_URL=http://localhost:8082/api npm --prefix frontend run build
```

The URL above is for a local build against the isolated demo. Use the actual public API address for a hosted build. On PowerShell, set `$env:VITE_API_BASE_URL` before running the build command.

Backend checks run from `backend`:

```sh
cd backend
sh mvnw test
```

Use `.\mvnw.cmd test` on Windows. Tests use an isolated H2 database and a test-only key, not local or hosted user records. The backend Docker build skips tests, so run this suite separately before deploying backend changes. The frontend Docker build runs frontend tests before building assets.

No automatic GitHub Actions workflow is configured. For deployments, follow the [Railway guide](RAILWAY.md) and run the read-only live verifier after health checks pass.

## Documentation and screenshots

Keep visitor-facing information in the root README and detailed instructions under `docs/`. Use relative links for repository files. Describe only implemented features and distinguish demo data from real usage metrics. Use actual application screenshots with fictional accounts; do not commit fabricated UI mockups as product evidence.

## Code conventions

Use the configured API client, shared controls, and existing CSS variables. Keep permissions in the backend even when the interface hides an action. Add regression coverage for meaningful behavior changes; simple wording and layout edits generally need build and visual verification rather than tests that repeat the implementation.
