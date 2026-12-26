# Admin members-blacklist Frozen API & Event Contract

Base path: `/api/v1/admin/members/blacklist` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Entitlement: `@RequireFeature('admin:members-blacklist')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `POST /api/v1/admin/members/blacklist` — `Idempotency-Key` required, JWT `actorId` required (`401`), ignores spoofed `blacklistedBy`, maps legacy `DISCIPLINE -> INDISCIPLINE_MISCONDUCT` & `TEMPORARY -> TEMPORARY_30_DAYS`, fixes `\\D` phone digit lookup, checks branch/member ownership (`404`), blocks linked member (`::public.admin_members_status_enum`), emits `ADMIN.MEMBERS_BLACKLIST.BLACKLISTED` + `audit_logs`.
2. `PATCH /api/v1/admin/members/blacklist/:id/revoke` — `Idempotency-Key` required, JWT `actorId` required (`401`), ignores spoofed `pardonedBy`, `FOR UPDATE OF bl` (`404` missing, `409` already `REVOKED`), uses tenant timezone for `pardon_date`, restores `BLOCKED -> ACTIVE` if no other active ban remains, emits `ADMIN.MEMBERS_BLACKLIST.REVOKED` + `audit_logs`.
3. `GET /api/v1/admin/members/blacklist` — escaped LIKE search (`ESCAPE '\\'`), deterministic sort `bl.created_at DESC, bl.id DESC`, `?format=rag` PII-redacted.

## Emitted Outbox Events (Rule 50 — `src/core/event-registry.constants.ts:168-170`)
- `ADMIN.MEMBERS_BLACKLIST.BLACKLISTED`
- `ADMIN.MEMBERS_BLACKLIST.REVOKED`

## Notes
- Actor names on create/revoke are resolved via repository (`findActorDisplayName`) from `public.users.display_name` (falling back to email, then `'Administrator'`).
- Pre-block member audit snapshot (`status`, `seat_id`, `locker_id`) is read via repository (`findMemberAuditSnapshot`).
- `confiscatedDeposit=true` forfeits active `HELD` deposits in `admin_security_deposits` and posts balanced double-entry `ledger_entries` via `admin-members-blacklist-deposit.helper.ts`.
- Frontend `url_config.ts` declares `DETAIL` helper path (`/:id`), currently unused by `admin_members_blacklist_api.ts`; no `GET /:id` route is part of the current contract.
