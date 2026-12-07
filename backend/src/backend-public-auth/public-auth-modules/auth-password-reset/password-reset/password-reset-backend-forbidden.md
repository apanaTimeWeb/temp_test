# password-reset-backend-forbidden.md

1. **Never update `public.users.password_hash` without atomically consuming the OTP first.**
   Consequence: Allows an OTP to be reused multiple times under concurrent requests. (Rule 41).
2. **Never skip revoking active `public.user_sessions` after a password reset.**
   Consequence: Compromised sessions remain valid even after the user resets their password. (Rule 52).
3. **Never accept `confirmPassword` in `PublicAuthPasswordResetRequestDto`.**
   Consequence: Breaks `forbidNonWhitelisted` validation and frontend contract parity. (Rule 37).
4. **Never write raw SQL directly in `PublicAuthPasswordResetService`.**
   Consequence: Breaks repository isolation. (Rule 7, Rule 89).
5. **Never import code from sibling auth sub-modules.**
   Consequence: Breaks sub-module ZIP portability. (Rule 0A.2, Rule 0C).
