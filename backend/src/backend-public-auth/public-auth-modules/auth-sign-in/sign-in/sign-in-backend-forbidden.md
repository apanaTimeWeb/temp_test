# sign-in-backend-forbidden.md

1. **Never trust `role` from the request body as authorization evidence.** Always verify `public.role_user_assignments` and active `public.libraries` status for non-superadmin users. (Rule 83, Rule 0G).
2. **Never store or log plaintext passwords, raw session/refresh tokens, or raw email PII in `AUTH.SIGN_IN.LOGIN_FAILED` outbox events.** (Rule 14, Rule 35, Rule 52).
3. **Never bypass `PublicAuthSignInReadRepository` / `PublicAuthSignInSessionReadRepository` / `PublicAuthSignInWriteRepository` with inline SQL in services or controllers.** (Rule 7, Rule 89).
4. **Never remove the 5-attempt lockout check (`PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS`) or advisory lock serialization.** (Rule 54).
5. **Never call `CoreAuthorizationContextService.warmAfterLogin` / `invalidateSession` inside an open DB transaction.** Always run cache operations post-commit. (Rule 8B).
6. **Never read `process.env` directly inside services or helpers; inject `ConfigService`.** (Rule 13).
7. **Never import files from sibling auth sub-modules (`auth-account-registration`, `auth-password-recovery`, `auth-password-reset`).** (Rule 0A.2, Rule 0C).
