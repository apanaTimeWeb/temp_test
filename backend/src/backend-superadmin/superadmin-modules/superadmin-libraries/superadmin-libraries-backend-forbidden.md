# superadmin-libraries — Backend Forbidden Patterns

## FORBIDDEN-1: Cross-Submodule Direct Imports or DI Injection
Pattern: Direct imports between `libraries-overview`, `libraries-onboarding-setup`, and `libraries-profile-configuration`.
Consequence: Breaks Tier-4 autonomous sub-module isolation and fails `audit:wet-source`.
Rule: Rule 0A.2, Rule 0B.

## FORBIDDEN-2: Accepting Raw Passwords in Library Admin Account Creation
Pattern: Accepting plaintext `password` fields on `POST /libraries/:id/accounts`.
Consequence: Violates invite-only `secure_invitation_link` provisioning security policy.
Rule: Rule 35, Rule 52.

## FORBIDDEN-3: Returning Sensitive Owner PII (`gstNumber`, `email`, `phone`) in RAG Output
Pattern: Rendering owner contact PII inside `?format=rag` markdown strings.
Consequence: Violates Rule 117 automated sensitive field masking.
Rule: Rule 117.

## FORBIDDEN-4: Unaudited Tenant Status Transitions or Missing `Idempotency-Key`
Pattern: Mutating library lifecycle (`Active` / `Suspended` / `Maintenance`) without UUIDv4 `Idempotency-Key` or `If-Match` revision.
Consequence: Duplicate provisioning or lost concurrent updates.
Rule: Rule 41, Rule 103.

## FORBIDDEN-5: Direct Tenant DB Provisioning Inside HTTP Request Thread
Pattern: Creating tenant databases synchronously without BullMQ provisioning job + state machine (`core/tenant-registry`).
Consequence: Hangs HTTP requests and leaves orphaned partial tenant schemas.
Rule: Rule 23, Rule 39.
