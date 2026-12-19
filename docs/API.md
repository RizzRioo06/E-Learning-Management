# API overview

All routes below are relative to `/api`. The current route definitions and request DTOs are in the [controllers](../backend/src/main/java/com/elearn/lms/controller/) and [DTO package](../backend/src/main/java/com/elearn/lms/dto/). This is an overview of implemented routes, not a generated OpenAPI specification.

Authenticated requests use `Authorization: Bearer <token>`. Ownership and administrator-scope checks still apply when a route accepts a role. See [security and access](SECURITY.md).

## Authentication

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/student/signup` | Register a student |
| POST | `/auth/student/login` | Student login |
| POST | `/auth/instructor/signup` | Register an instructor |
| POST | `/auth/instructor/login` | Instructor login |
| POST | `/admins/auth/login` | Administrator login |
| POST | `/auth/student/forgot-password` | Request a student reset link |
| POST | `/auth/student/reset-password` | Consume a student reset token |
| POST | `/auth/instructor/forgot-password` | Request an instructor reset link |
| POST | `/auth/instructor/reset-password` | Consume an instructor reset token |

Email delivery is disabled in the demo. Sign-out clears the frontend session; there is no dedicated logout endpoint.

## Courses and content

| Method | Route | Purpose |
|---|---|---|
| GET | `/courses` | List visible courses; public visitors see published courses |
| GET | `/courses/{id}` | Read a published course or a draft the caller manages |
| GET | `/courses/instructor/{instructorId}` | List courses for an instructor, subject to visibility rules |
| POST / PUT / DELETE | `/courses` / `/courses/{id}` | Create, update, or delete an authorized course |
| GET | `/categories` | List categories |
| POST | `/categories` | Create/reuse a normalized category name as an instructor or authorized administrator |
| PUT / DELETE | `/categories/{id}` | Administrator category management |
| GET | `/course-modules/course/{courseId}` | Read modules for a course the caller can access |
| POST / PUT / DELETE | `/course-modules` / `/course-modules/{id}` | Manage course modules |
| GET | `/course-contents/module/{moduleId}` | Read accessible module lessons |
| POST / PUT / DELETE | `/course-contents` / `/course-contents/{id}` | Manage lesson content |
| POST | `/course-contents/upload` | Upload an authorized lesson file using multipart form data |
| GET | `/course-contents/files/{contentType}/{fileName}` | Retrieve a public lesson file by its media path |

## Enrollment and learning

| Method | Route | Purpose |
|---|---|---|
| POST | `/enrollments` | Enroll the current student, or enroll through authorized administration |
| GET | `/enrollments/student/{studentId}` | Read the student's enrollments |
| GET | `/enrollments/course/{courseId}` | Read enrollments for a managed course |
| GET | `/enrollments/check?studentId=…&courseId=…` | Check an authorized enrollment relationship |
| PATCH | `/enrollments/{enrollmentId}/status?status=…` | Update status; completion requirements remain enforced |
| DELETE | `/enrollments/{enrollmentId}` | Remove an authorized enrollment |
| POST | `/progress/mark-completed` | Save completion of an actual enrolled lesson |
| GET | `/progress/course/{courseId}/student/{studentId}` | Read course and module progress |
| GET | `/quizzes/content/{contentId}` | Read an accessible quiz; correct answers require manager access |
| POST | `/quizzes/attempt` | Submit answers and calculate the score on the server |
| POST / PUT / DELETE | `/quizzes` / `/quizzes/{id}` | Manage quiz questions and settings |
| GET | `/quizzes/{quizId}/student/{studentId}/attempts` | Read authorized attempt history |

## Accounts, awards, and analytics

| Method | Route | Purpose |
|---|---|---|
| GET / POST / PUT / DELETE | `/admins`, `/students`, `/instructors`, and their `/{id}` routes | Role-specific account management; inspect the corresponding controller for operation-specific access |
| GET | `/certificates/student/{studentId}` | Read the student's certificates |
| POST | `/certificates/generate/student/{studentId}/course/{courseId}` | Issue an authorized award after server-validated completion |
| GET | `/certificates/verify/{uniqueCode}` | Public certificate verification |
| GET | `/badges/student/{studentId}` | Read the student's earned badges |
| GET | `/analytics/instructor/{instructorId}` | Authorized instructor statistics |
| GET | `/analytics/admin` | Administrator platform statistics |

`GET /health` is outside `/api`. Backend readiness is reported only after startup work, including demo seeding, finishes.

Response envelopes vary between the older controllers. Use the matching frontend service or inspect the controller instead of assuming every endpoint returns the same shape. The live verifier checks expected behavior without modifying records.
