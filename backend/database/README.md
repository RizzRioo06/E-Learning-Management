# Database reference files

The current schema comes from the [JPA entities](../src/main/java/com/elearn/lms/entity/). Normal application startup uses Hibernate schema updates; the demo profile seeds its records through application services.

- [create_portfolio_demo.sql](create_portfolio_demo.sql) creates the dedicated `lms_portfolio_demo` database without dropping existing tables. See the [Railway guide](../../docs/RAILWAY.md) before use.
- [legacy/lms_schema.sql](legacy/lms_schema.sql) is the original schema/sample-data snapshot. It includes destructive statements and is retained for historical reference only. Do not use it to initialize the current application or an existing database.
