# LearnHub API

Java 17 / Spring Boot REST API using Spring Security, Spring Data JPA, MySQL, and JWT authentication.

See the [project overview](../README.md), [local setup](../docs/LOCAL_SETUP.md), [API routes](../docs/API.md), and [security/access guide](../docs/SECURITY.md).

## Run and test

From this directory, after configuring the database and private local settings:

```sh
sh mvnw spring-boot:run
sh mvnw test
```

On Windows, use `mvnw.cmd`. The default profile reads `.env.local` as Java properties from the backend working directory. Tests use an isolated H2 database and test-only configuration.

For the complete seeded demo, run `sh demo.sh start` from the repository root instead. See [demo isolation and accounts](../docs/DEMO.md).

## Source layout

`controller/` handles HTTP requests, `service/` applies business rules, `repository/` accesses data, `entity/` defines JPA mappings, `dto/` defines API payloads, and `security/` centralizes authentication and ownership rules. These packages are under `src/main/java/com/elearn/lms/`.

JPA entities define the current database schema. The [database directory](database/README.md) documents the create-only demo SQL and historical reference snapshot.
