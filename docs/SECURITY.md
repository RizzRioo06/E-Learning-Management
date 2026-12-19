# Security and access

LearnHub uses Spring Security, JWT bearer authentication, BCrypt password hashing, and server-side role/ownership checks. This guide describes the current implementation and its limits; it is not a security certification.

## Credentials and configuration

Private database credentials, signing keys, and first-admin settings belong in deployment variables or ignored local files. Never commit `backend/.env.local`, `backend/.env.demo.local`, or frontend local overrides. The public credentials in the [demo guide](DEMO.md) belong only to the isolated fictional sandbox.

`APP_JWT_SECRET` must be a new Base64-encoded random key of at least 32 decoded bytes. Startup rejects missing, too-short, and known public example keys. Keep the key stable across ordinary redeploys; changing it invalidates existing tokens. `PORT` takes precedence over `SERVER_PORT` on the deployment host.

The default local Spring profile imports `.env.local` as Java properties from the backend working directory. The demo profile excludes that import and the private administrator bootstrap. Spring does not automatically load arbitrary `.env` files. See [local setup](LOCAL_SETUP.md) and [environment examples](../backend/env.example).

## Authentication and authorization

- JWTs identify both the signed role and the corresponding account ID. This separates student, instructor, and administrator accounts even when emails overlap.
- Students access their own learning records. Instructors manage owned courses and relevant enrolled-student records. Administrator scopes add further restrictions.
- Published course metadata, categories, and certificate verification are public. Lesson/module access requires the corresponding enrollment or management permission.
- Password hashes are excluded from account JSON. Password or email changes invalidate existing login tokens.
- Password-reset tokens expire and are single-use, with locking during consumption. Reset links use the configured frontend address. Real SMTP configuration is required outside the demo; demo mail delivery is disabled.

## Administrator access levels

| Stored value | Capabilities |
|---|---|
| `ALL` | Full platform and administrator management |
| `CONTENT_MANAGER` | Change courses, categories, modules, lessons/uploads, and quizzes; view other allowed records |
| `USER_MANAGER` | Change students, instructors, and enrollments; view content records |
| `READ_ONLY` | View allowed records and analytics without write operations |

Limited administrators cannot inspect or change administrator accounts or grant themselves access. Scope changes take effect on subsequent requests because the filter reloads the current account. Unknown stored values are treated as read-only; legacy blank values retain the existing full-administrator behavior. The service validates new values and prevents deletion or demotion of the last full administrator.

Instructors can create category names. Names are trimmed, normalized, limited to 100 characters, and matched without case sensitivity to avoid duplicate categories. Creation ignores client-supplied IDs and does not overwrite existing records. Updating or deleting categories remains an administrator operation.

## Completion and awards

The API verifies enrollment and the actual content/module/course relationship before accepting progress. Quizzes require the 70% passing threshold. Certificates and badges depend on recorded completion of the required course content; a client-provided status alone cannot award completion.

## Uploaded files

The storage service restricts lesson extensions, generates UUID filenames, and resolves files within the configured upload directory. Traversal, absolute-path access, and symbolic-link escapes are rejected.

Media URLs remain public because the current video/document player does not attach a bearer token to file requests. Anyone with a media URL can retrieve the file. Extension restrictions are not malware scanning. Persistent volumes retain uploads through normal restarts and redeploys.

## Current limitations

- Browser authentication uses localStorage rather than HttpOnly session cookies.
- Private media delivery and upload scanning are not implemented.
- The public full-admin sandbox is shared and must contain fictional records only.
- Broader browser/accessibility testing, request-abuse controls, and a complete production security review remain work to plan.

## Reporting an issue

Do not post credentials, personal data, or a working exploit against the shared demo in a public issue. Contact a repository maintainer privately first when an issue contains sensitive details. No dedicated security-reporting email is configured in this repository.
