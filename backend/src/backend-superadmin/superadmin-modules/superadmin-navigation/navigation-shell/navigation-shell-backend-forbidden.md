# Superadmin navigation-shell Forbidden Invariants & Anti-Patterns

1. Never import sibling `@Module`, services, repositories, or DTOs from other superadmin submodules.
2. Never place raw SQL, `DataSource`, or mutable `Map` business state inside controllers or services.
3. Never read acting `actorId` or `sessionId` from body/query; always use `resolveVerifiedSuperadminActor(req)`.
4. Never remove `SuperadminIdempotencyInterceptor` or `Idempotency-Key` checks from command routes.
5. Never leak raw email addresses in `?format=rag` responses or raw DB errors in HTTP responses.
6. Never emit inline event strings; always reference `SUPERADMIN_NAVIGATION_SHELL_EVENTS`.
7. Never add runtime `CREATE TABLE` DDL inside repositories; schema belongs in `navigation-shell-migrations/`.
