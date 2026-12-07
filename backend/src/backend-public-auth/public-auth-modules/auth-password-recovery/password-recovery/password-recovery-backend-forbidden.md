# password-recovery-backend-forbidden.md

1. **Never return different HTTP statuses or messages for matched vs unmatched `identity`.**
   Consequence: Leaks registered user emails/phones to attackers (account enumeration). (Rule 35).
2. **Never store plaintext OTPs in `public.password_reset_otps` or log them.**
   Consequence: Database read exposure allows immediate account takeover. Always store SHA-256 `otp_digest`. (Rule 14, Rule 35).
3. **Never skip revoking previous unconsumed OTPs before issuing a new one.**
   Consequence: Leaves multiple valid OTPs active simultaneously.
4. **Never write raw SQL directly in `PublicAuthPasswordRecoveryService`.**
   Consequence: Breaks repository isolation. (Rule 7, Rule 89).
5. **Never import code from sibling auth sub-modules.**
   Consequence: Breaks sub-module ZIP portability. (Rule 0A.2, Rule 0C).
