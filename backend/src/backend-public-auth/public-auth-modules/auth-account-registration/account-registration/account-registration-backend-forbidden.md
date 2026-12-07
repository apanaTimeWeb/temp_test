# account-registration-backend-forbidden.md

1. **Never remove the `Idempotency-Key` replay check before `createUser`.**
   Consequence: Retried signup requests will fail with spurious 409 conflicts or create duplicate accounts. (Rule 103).
2. **Never skip `existsByEmail` or `existsByPhone` duplicate checks.**
   Consequence: Violates unique identity invariants across `public.users`. (Rule 36).
3. **Never persist plaintext passwords or accept `confirmPassword` in backend DTOs.**
   Consequence: Password exposure or `forbidNonWhitelisted` validation drift. (Rule 35, Rule 37).
4. **Never write raw SQL directly in `PublicAuthAccountRegistrationService`.**
   Consequence: Breaks repository isolation and AI single-file repairability. (Rule 7, Rule 89).
5. **Never import code from sibling auth sub-modules.**
   Consequence: Breaks sub-module ZIP portability. (Rule 0A.2, Rule 0C).
