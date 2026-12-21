# password-reset-backend-forbidden.md

1. **Never update `public.users.password_hash` without atomically consuming a non-deleted OTP first.**
   Consequence: Allows an OTP to be reused multiple times under concurrent requests or after soft-delete. (Rule 29, Rule 41).
2. **Never skip revoking active `public.user_sessions` or post-commit auth cache invalidation after a password reset.**
   Consequence: Compromised sessions or cached tokens remain valid after reset. (Rule 52, Rule 106).
3. **Never omit `AUTH.PASSWORD_RESET.COMPLETED` or `AUTH.PASSWORD_RESET.SESSIONS_REVOKED` from `src/core/event-registry.constants.ts`.**
   Consequence: `CoreAuthDomainDispatchRepository` strands outbox rows permanently. (Rule 8 A.1, Rule 50).
4. **Never fail a committed password reset if post-commit `authContext.invalidateUser()` throws.**
   Consequence: Returns spurious `500` even though password and sessions already changed in PostgreSQL. (Rule 106).
5. **Never accept `confirmPassword` in `PublicAuthPasswordResetRequestDto` or log raw OTPs/passwords.**
   Consequence: Breaks `forbidNonWhitelisted` validation or leaks credentials. (Rule 14, Rule 35, Rule 37).
6. **Never write raw SQL directly in `PublicAuthPasswordResetService` or import sibling auth sub-modules.**
   Consequence: Breaks repository isolation and sub-module ZIP portability. (Rule 0A.2, Rule 7, Rule 89).
