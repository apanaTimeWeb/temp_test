---
submodule: security-threats
role: superadmin
domain: superadmin-security
status: verified-module-scoped
base_path: /api/v1/superadmin/security/threats
---

# Backend Feature Specification: security-threats

## 1. Purpose
Manage platform-level security threat incidents: filtered paginated listing with KPI counts, incident reporting, and mitigation workflow.

## 2. Ownership
Strictly owns `public.superadmin_security_threats_records` and conditional schema entity `public.superadmin_security_threat_records`.

## 3. Actors & Roles
`UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.

## 4. Permissions
- View: `superadmin.security.threats.view`
- Write: `superadmin.security.threats.create`, `superadmin.security.threats.manage`

## 5. Endpoints
- `GET /api/v1/superadmin/security/threats`
- `POST /api/v1/superadmin/security/threats`
- `PATCH /api/v1/superadmin/security/threats/:id/mitigate`

## 6. Query Parameters
`page` (`1..1000`), `limit` (`1..100`), `severity`, `status`, `search` (max 120), `format` (`json|rag`).

## 7. Request Payloads
`POST`: `{ severity, sourceIp, description, targetEmail?, reason? }`.

## 8. Response Shapes
Paginated `{ items, total, page, limit, totalPages, hasNext, hasPrev, counts }` wrapped by `SuperadminResponseInterceptor`.

## 9. RAG Projection
Sanitized IP-masked markdown via `mapSecurityThreatsToRagMarkdown`.

## 10. Business Rules
- Reported incidents always start in `OPEN`.
- Duplicate/soft-deleted ID insert returns `409 Conflict` (`ON CONFLICT DO NOTHING RETURNING id`).
- Mitigation uses `FOR UPDATE` row lock inside PostgreSQL transaction.

## 11. Validation
Strict Zod schemas in `threats-dto/superadmin-security-threats.dto.ts` (IPv4/IPv6 check via `node:net`).

## 12. Security Controls
JWT + Roles guard, permission checks, LIKE escaping (`ESCAPE '\\'`), safe PG error mapping (no raw `error.message` leaks).

## 13. Audit Logging
Atomic `public.audit_logs` insert (`$5::text` cast) on report and mitigate.

## 14. Domain Events
`SECURITY.THREATS.REPORTED`, `SECURITY.THREATS.MITIGATED`, `SECURITY.THREATS.REOPENED`.

## 15. Idempotency
`SuperadminIdempotencyInterceptor` on command controller.

## 16. Persistence & Schema
Active `public.superadmin_security_threats_records`; conditional `public.superadmin_security_threat_records` (`1796477400005`).

## 17. Error Handling
Typed `400/403/404/409/500` exceptions with `errorCode` and `messageKey`.

## 18. Localization
Roman Hinglish EN/HI bundles in `threats-locales/{en,hi}/`.

## 19. Performance
Parallel `Promise.all` for filtered count, summary counts, and data page; deterministic `ORDER BY detected_at DESC, updated_at DESC, id DESC`.

## 20. Offline Testability
8-state mock catalog in `threats-tests/fixtures/superadmin-security-threats-mock-scenarios.ts`.

## 21. Verification
Compiled unit tests, source conditional schema test, live read-only PostgreSQL test, and `sql-schema-parity-audit`.

## 22. Open Follow-Ups
Register emitted events in `src/core/event-registry.constants.ts`; align host `CoreApiExceptionFilter` sub-code passthrough.
