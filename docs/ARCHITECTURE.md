# Architecture

LearnHub has a React single-page application, one Spring Boot REST API, and a MySQL database. The backend follows controller → service → repository layers.

## Runtime

```mermaid
flowchart LR
    Browser[Browser / React] <-->|HTTPS REST and JWT| API[Spring Boot API]
    Frontend[Nginx frontend] -->|HTML, JavaScript, CSS| Browser
    API <-->|JPA / JDBC| DB[(MySQL)]
    API <-->|Lesson files| Volume[(Upload volume)]
    API -.->|Optional, disabled in demo| SMTP[SMTP server]
```

The browser calls the API directly using the address compiled from `VITE_API_BASE_URL`. Axios adds the current bearer token. Nginx serves the built frontend and returns the HTML shell for client-side routes. On Railway, the backend connects to MySQL over private networking.

## Source map

| Area | Main entry points |
|---|---|
| Routes and layout | [main.jsx](../frontend/src/main.jsx), [AppFrame.jsx](../frontend/src/components/AppFrame.jsx), [SiteHeader.jsx](../frontend/src/components/SiteHeader.jsx) |
| Frontend API access | [apiClient.js](../frontend/src/api/apiClient.js), [services/api.js](../frontend/src/services/api.js) |
| Course authoring | [CourseManagement.jsx](../frontend/src/components/CourseManagement.jsx), [CourseModal.jsx](../frontend/src/components/CourseModal.jsx) |
| Learning | [Enroll.jsx](../frontend/src/pages/students/Enroll.jsx), [CoursePlayer.jsx](../frontend/src/pages/instructors/CoursePlayer.jsx), [QuizPlayer.jsx](../frontend/src/components/QuizPlayer.jsx) |
| API layers | [Controllers](../backend/src/main/java/com/elearn/lms/controller/), [services](../backend/src/main/java/com/elearn/lms/service/), [repositories](../backend/src/main/java/com/elearn/lms/repository/) |
| Data model | [JPA entities](../backend/src/main/java/com/elearn/lms/entity/) |

The course player is shared by the learning flow, despite its historical placement under `pages/instructors/`.

## Data relationships

An instructor owns courses, each associated with a category. A course contains ordered modules, and modules contain ordered reading, video, or quiz content. Students enroll in courses. Progress references a student, course, module, and content item; quiz attempts record assessment results. Certificates and earned badges connect completion awards to students and courses.

The JPA entities define the current schema. The SQL snapshot under `backend/database/legacy/` is retained only as a historical reference.

## Access and completion

JWTs carry a role and the matching account ID. [AccessControl](../backend/src/main/java/com/elearn/lms/security/AccessControl.java) centralizes ownership checks. Administrator scopes are enforced in addition to role checks and are reloaded from the database for each authenticated request.

[CompletionPolicy](../backend/src/main/java/com/elearn/lms/service/CompletionPolicy.java) derives completion from enrollment, recorded lessons, and quiz attempts. Students explicitly mark reading/video content complete. Quizzes require a passing score of at least 70%; the browser cannot grant a certificate by supplying a completion flag alone.

## Demo isolation

The Spring `demo` profile enables [DemoDataSeeder](../backend/src/main/java/com/elearn/lms/config/DemoDataSeeder.java), disables email delivery, and uses a dedicated `lms_portfolio_demo` database. Seeding checks the database name and dataset marker, refuses unknown non-empty databases, and creates the sample records transactionally through application services. Restarts preserve visitor edits.

## Current tradeoffs

- Lists use client-side search/pagination after fetching records. Larger datasets would benefit from server-side queries and pagination.
- Authentication uses browser localStorage. Account changes invalidate existing tokens, but this is not an HttpOnly-cookie session design.
- Lesson uploads use a filesystem volume and public media URLs. Private delivery or multiple backend replicas would need a different storage/access strategy.
- Dashboards show current database snapshots. They do not store historical usage trends.
- Backend tests use H2; the deployed application uses MySQL. Browser, accessibility, and performance testing remain areas to extend.
