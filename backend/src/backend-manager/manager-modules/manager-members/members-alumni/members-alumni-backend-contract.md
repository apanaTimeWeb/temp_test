# Backend Contract: members-alumni

## Base Path
`/api/v1/manager/members/alumni`

## Endpoints (4/4)
1. `GET /api/v1/manager/members/alumni`
   - Query: `branchId?` (UUID), `search?` (`<=100`), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerMembersAlumniDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped PII-stripped RAG).
2. `GET /api/v1/manager/members/alumni/active-members`
   - Query: `branchId?` (UUID)
   - Response: `ApiSuccess<ManagerAlumniActiveMemberItem[]>` (branch-scoped active/suspended members with `BigInt`-rounded `securityDeposit`).
3. `POST /api/v1/manager/members/alumni` (`Idempotency-Key`)
   - Body: `memberId` (UUID), `leftDate` (ISO calendar date), `duration` (`<=64`), `exam` (`<=120`), `currentStatus`, `designation?` (`<=160`), `testimonial?` (`<=1000`), `depositSettlementStatus?`, `depositAmountMinor?` (`0..1e9`)
   - Response: `201 ApiSuccess<ManagerMembersAlumniDomain>` (`409` duplicate member, `403` cross-branch).
4. `DELETE /api/v1/manager/members/alumni/:id` (`Idempotency-Key`)
   - Response: `ApiSuccess<{ id: string }>` (`403` cross-branch, `404` missing).

## Live PostgreSQL Enums & Events
- `manager_alumni_records_current_status_enum`: `CLEARED_EXAM`, `EMPLOYED`, `HIGHER_STUDIES`, `OTHER`
- `manager_alumni_records_deposit_settlement_status_enum`: `HELD`, `SETTLED`, `REFUNDED`, `NONE` (live PG has NO `revision` column; see `ADR-001`)
- Registered emitted events: `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.
