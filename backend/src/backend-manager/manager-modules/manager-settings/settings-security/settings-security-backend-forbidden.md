# Manager settings-security Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or `@Module` from sibling sub-modules (`settings-branch-info`, `settings-help-support`).**
   Rule: `0A.2`, Gate 3.

2. **Never derive TOTP secrets deterministically from `userId` or a hardcoded HMAC key (removed `smartlibrary-manager-totp-v1`).**
   Use cryptographically random bytes (`crypto.randomBytes(20)`) only during new enrollment.
   Rule: `17`, `P0 Security`.

3. **Never invalidate Redis/auth cache inside an uncommitted DB transaction.**
   Always execute cache invalidation AFTER `ds.transaction()` commits.
   Rule: `28`.

4. **Never leak raw passwords, `passwordHash`, `secretKey`, `qrPayload`, `profile`, `activeSessions`, `loginHistory`, `ip`, `email`, `phone`, or `libraryId` into `audit_logs`, `outbox_events`, or `?format=rag`.**
   Rule: `17`, `117`.

5. **Never bypass cross-branch `403` isolation or skip `revision = revision + 1` on `admin_security_policies`, `user_sessions`, or `users`.**
   Rule: `0G`, `83`, `ADR-001`.
