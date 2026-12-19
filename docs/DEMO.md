# Demo walkthrough

[Open LearnHub](https://demo-frontend-portfolio-demo.up.railway.app) to explore a shared sandbox with fictional accounts and learning records.

## Accounts

| Role | Sign-in page | Email |
|---|---|---|
| Student | [Student sign-in](https://demo-frontend-portfolio-demo.up.railway.app/student/signin) | `student@demo.learnhub.test` |
| Instructor | [Instructor sign-in](https://demo-frontend-portfolio-demo.up.railway.app/instructor/signin) | `teacher@demo.learnhub.test` |
| Administrator | [Admin sign-in](https://demo-frontend-portfolio-demo.up.railway.app/admin/login) | `admin@demo.learnhub.test` |

The baseline password for all three is `LearnHubDemo123!`. These credentials are intentionally public and apply only to the demo. Sign out before switching roles.

The demo is shared: visitors can edit or delete records, including the public accounts. Redeploying preserves those changes. If an account no longer works, a maintainer must restore the baseline. Outbound email is disabled, so password reset does not send mail in this environment.

## Suggested walkthrough

1. **Browse as a guest.** Explore published courses and filter the catalog by category. Draft courses remain outside the public catalog.
2. **Learn as Alex Morgan.** Sign in as the student, continue *Web Foundations*, or enroll in *Spring Boot API Essentials*. Work through lessons, submit quizzes, and mark completed content. View the seeded certificate and badge for *SQL for Everyday Questions* in Accomplishments.
3. **Teach as Jordan Reed.** Sign in as the instructor. Inspect owned courses, manage their modules and lessons, edit quizzes, and try entering a new category in the course editor. Use a draft for experiments.
4. **Manage the platform.** Sign in as the administrator. Explore accounts, courses, enrollments, and current completion statistics. The demo administrator has full management access; limited access levels are also available when managing administrators.

Completing a course requires all its lesson records and passing quiz scores of at least 70%. Reading and video completion is an explicit student action, not automatic watch-time tracking.

## Baseline dataset

A fresh demo contains one administrator, two instructors, eight students, three categories, and four courses, including one draft. It also includes eight modules, sixteen reading/quiz lessons, eight quizzes, fourteen enrollments, and five completed enrollments with certificates and badges.

Progress, quiz attempts, and awards are created through the application services. These are fictional demonstration records, not usage or business-impact metrics. Visitor edits may change the current hosted totals.

## Local demo

With Docker Desktop running:

```sh
sh demo.sh start
```

Open [http://localhost:5174](http://localhost:5174). The same accounts are available on a fresh local dataset. The local demo has its own database and upload volumes, separate from the normal development environment and Railway.

```sh
sh demo.sh status
sh demo.sh stop
sh demo.sh start
```

Stop and start preserve data. To discard local demo edits and restore the baseline:

```sh
sh demo.sh reset
```

Reset deletes only the fixed `elearning-portfolio-demo` Docker project's database and upload volumes, regenerates its infrastructure secrets, and seeds a fresh dataset. It does not reset Railway or the normal development database.

For configuration and live reload, see [local setup](LOCAL_SETUP.md). Hosted reset instructions are in the [maintainer section of the Railway guide](RAILWAY.md#restore-the-hosted-demo).

## Useful portfolio screenshots

Capture the actual running application using fictional demo data:

- Course catalog: browsing and category filters.
- Instructor course editor: categories, publication controls, and thumbnail preview.
- Course player: lesson navigation, progress, and quiz results.
- Accomplishments: earned badges and certificate view.
- Administrator overview: current enrollment and completion statistics.

Keep captions specific to implemented behavior and label platform figures as demo data.
