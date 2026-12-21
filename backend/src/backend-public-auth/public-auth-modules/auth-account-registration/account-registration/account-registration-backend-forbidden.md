# account-registration-backend-forbidden.md

1. **Never remove the `Idempotency-Key` replay check or advisory locks before `createUser`.**
   Consequence: Retried or concurrent signup requests will create duplicate accounts (especially `phone`, which has no DB unique constraint in `core/identity`) or fail with spurious 409 conflicts. (Rule 41, Rule 103).
2. **Never skip `existsByEmail` or `existsByPhone` duplicate checks or remove `email`/`phone` sanitization.**
   Consequence: Violates unique identity invariants across `public.users`, allows stored HTML/XSS, or lets `<b/>` payloads bypass `minLength: 2`. (Rule 36, Rule 46).
3. **Never persist plaintext passwords, log raw email/phone/passwords, or accept `confirmPassword` in backend DTOs.**
   Consequence: Credential/PII exposure or `forbidNonWhitelisted` validation drift. (Rule 14, Rule 35, Rule 37).
4. **Never omit `AUTH.REGISTRATION.CREATED` from `src/core/event-registry.constants.ts` or write `outbox_events` outside the signup transaction.**
   Consequence: `CoreAuthDomainDispatchRepository` strands outbox rows permanently or loses events on crash. (Rule 8 A.1, Rule 50).
5. **Never write raw SQL directly in `PublicAuthAccountRegistrationService` or leak raw DB/exception prose in 5xx responses.**
   Consequence: Breaks repository isolation and leaks internal schema details to unauthenticated callers. (Rule 7, Rule 28, Rule 89).
6. **Never import code from sibling auth sub-modules (`auth-sign-in`, `auth-password-recovery`, `auth-password-reset`).**
   Consequence: Breaks autonomous sub-module ZIP portability. (Rule 0A.2, Rule 0C).
