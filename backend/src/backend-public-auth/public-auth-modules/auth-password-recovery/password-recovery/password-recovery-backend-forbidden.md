# password-recovery-backend-forbidden.md

1. **Never return different HTTP statuses or messages for matched vs unmatched `identity`.**
   Consequence: Leaks registered user emails/phones to attackers (account enumeration). (Rule 35).
2. **Never store plaintext OTPs in `public.password_reset_otps` or log raw OTPs, emails, or phones.**
   Consequence: Database or log exposure enables immediate account takeover. Always store SHA-256 `otp_digest` matching `auth-password-reset`. (Rule 14, Rule 35).
3. **Never skip revoking previous active (`deleted_at IS NULL`) unconsumed OTPs or advisory locks before issuing a new one.**
   Consequence: Concurrent requests leave multiple valid OTPs active simultaneously. (Rule 29, Rule 41).
4. **Never use non-canonical phone whitespace in advisory lock keys or idempotency fingerprints.**
   Consequence: Equivalent retries (`+91 9876543210` vs `+919876543210`) race or trigger false `409` conflicts. (Rule 41, Rule 103).
5. **Never write raw SQL directly in `PublicAuthPasswordRecoveryService` or leak raw DB/exception prose in 5xx responses.**
   Consequence: Breaks repository isolation and leaks schema details to unauthenticated callers. (Rule 7, Rule 28, Rule 89).
6. **Never import code from sibling auth sub-modules (`auth-account-registration`, `auth-password-reset`, `auth-sign-in`).**
   Consequence: Breaks autonomous sub-module ZIP portability. (Rule 0A.2, Rule 0C).
