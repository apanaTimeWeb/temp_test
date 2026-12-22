# Backend Contract: members-directory

## Base Path
`/api/v1/manager/members/directory`

## Endpoints (7/7)
1. `GET /api/v1/manager/members/directory`
   - Query: `branchId?` (UUID), `status?` (`ACTIVE | EXPIRED | SUSPENDED | BLOCKED | PENDING | ON_LEAVE->SUSPENDED | ALL`), `search?` (`<=120`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerMembersDirectoryDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/members/directory/edit-options`
   - Response: `ApiSuccess<ManagerDirectoryEditOptions>` (`plans` with `BigInt` `priceMinor`, branch-scoped `shifts`/`availableSeats`/`availableLockers`).
3. `GET /api/v1/manager/members/directory/export-csv`
   - Response: `ApiSuccess<{ filename, csv, count }>` (bounded `1000` rows, formula-safe CSV, tenant date filename).
4. `GET /api/v1/manager/members/directory/:id`
   - Response: `ApiSuccess<ManagerMembersDirectoryDomain>` (`403` cross-branch, `404` missing).
5. `PATCH /api/v1/manager/members/directory/:id/status` (`Idempotency-Key`)
   - Body: `status` (incl. `ON_LEAVE->SUSPENDED`), `expiryDate?`, `releaseSeat?`
   - Response: `ApiSuccess<ManagerMembersDirectoryDomain>`.
6. `POST /api/v1/manager/members/directory/:id/graduate` (`Idempotency-Key`)
   - Body: `leftDate`, `duration`, `exam`, `currentStatus`, `designation?`, `testimonial?`, `releaseSeat?`, `depositSettlementStatus?`, `depositAmountMinor?`
   - Response: `ApiSuccess<ManagerMembersDirectoryDomain>`.
7. `PATCH /api/v1/manager/members/directory/:id` (`Idempotency-Key`)
   - Body: profile fields (`department<=80`, `phone<=32`, `email<=254`, `address<=255`, branch-scoped `shift`/`seat`/`locker` with occupied-seat `409`).
   - Response: `ApiSuccess<ManagerMembersDirectoryDomain>`.

## Live PostgreSQL Enums & Events
- `admin_members_status_enum`: `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING` (`'ON_LEAVE'` alias mapped to `'SUSPENDED'`)
- `manager_alumni_records`: live PG uses enums and has NO `revision` column (`ADR-001`)
- Registered emitted events: `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.
