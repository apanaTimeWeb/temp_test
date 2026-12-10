# PublicAuth auth-account-registration Domain Forbidden Invariants

1. **Never place controllers/services/repositories directly in auth-account-registration/.** (Rule 0A.2, Critical Structure Gate)
2. **Never read `process.env` inside feature services; inject `ConfigService`.** (Rule 13)
3. **Never import business modules from `backend-admin`, `backend-manager`, or `backend-superadmin`.** (Rule 0A.2)
4. **Never log raw passwords, tokens, or OTPs.** (Rule 14, Rule 35)
5. **Never skip `Idempotency-Key` on state-mutating auth commands.** (Rule 103)
