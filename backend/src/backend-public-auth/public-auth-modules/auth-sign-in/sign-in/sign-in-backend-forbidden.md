# sign-in-backend-forbidden.md

1. **Never trust `role` from the request body as authorization evidence.**
   Consequence: Any user could escalate to `superadmin` by editing the JSON payload. Always verify `public.role_user_assignments`. (Rule 83, Rule 0G).
2. **Never store or log plaintext passwords or raw session tokens.**
   Consequence: Database or log compromise exposes all user sessions. Always store scrypt password hashes and SHA-256 session token hashes. (Rule 14, Rule 35, Rule 52).
3. **Never bypass `PublicAuthSignInReadRepository` / `PublicAuthSignInWriteRepository` with inline SQL in services or controllers.**
   Consequence: Breaks AI single-file repair isolation and persistence boundary. (Rule 7, Rule 89).
4. **Never remove the 5-attempt lockout check (`PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS`).**
   Consequence: Exposes login endpoint to unlimited credential stuffing / brute-force attacks. (Rule 54).
5. **Never import files from sibling auth sub-modules (`auth-account-registration`, `auth-password-recovery`, `auth-password-reset`).**
   Consequence: Breaks sub-module ZIP portability and violates WET isolation. (Rule 0A.2, Rule 0C).
