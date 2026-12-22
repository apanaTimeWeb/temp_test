# Backend Contract: lockers-management

## Base Path
`/api/v1/manager/lockers`

## Endpoints (6/6)
1. `GET /api/v1/manager/lockers`
   - Query: `branchId?` (UUID), `status?` (`FREE | OCCUPIED | MAINTENANCE | EXPIRED | UNKNOWN | ALL`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerLockerItemDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/lockers/member-options`
   - Response: `ApiSuccess<ManagerLockerMemberOption[]>` (branch-scoped active members without locker).
3. `POST /api/v1/manager/lockers` (`Idempotency-Key`)
   - Body: `lockerCode` (`1..32`), `branchId?` (UUID), `keyNumber?` (`<=32`), `status?` (`FREE | MAINTENANCE`)
   - Response: `201 ApiSuccess<ManagerLockerItemDomain>` (`409` duplicate code).
4. `POST /api/v1/manager/lockers/:lockerId/allot` (`Idempotency-Key`)
   - Body: `memberId` (UUID), `keyNumber?` (`<=32`), `expiryDate?` (ISO date)
   - Response: `ApiSuccess<ManagerLockerItemDomain>` (`409` busy locker / member already holds locker).
5. `PATCH /api/v1/manager/lockers/:lockerId/release` (`Idempotency-Key`)
   - Response: `ApiSuccess<ManagerLockerItemDomain>` (`409` already free).
6. `PATCH /api/v1/manager/lockers/:lockerId/report-lost-key` (`Idempotency-Key`)
   - Body: `fineMinor` (`0..1e9`), `deductFromDeposit?`, `vacateNow?`, `notes?` (`<=255`)
   - Response: `ApiSuccess<ManagerLockerItemDomain>` (inserts `manager_fines` with live status `PAID` or `PENDING`, never ghost `'UNPAID'`).

## Live PostgreSQL Enums & Events
- `public.admin_lockers_status_enum`: `FREE`, `OCCUPIED`, `MAINTENANCE`, `EXPIRED`, `UNKNOWN`
- `public.manager_fines_status_enum`: `PENDING`, `PAID`, `WAIVED`, `OVERDUE` (`'UNPAID'` does NOT exist!)
- `public.admin_security_deposits_status_enum`: `HELD`, `REFUNDED`, `FORFEITED`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.
