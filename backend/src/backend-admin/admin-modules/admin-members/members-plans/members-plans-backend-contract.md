# Admin members-plans Frozen API & Event Contract

Base path: `/api/v1/admin/members/plans` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (7 routes)

### 1. `GET /api/v1/admin/members/plans`
- **Handler**: `AdminMembersPlansQueryController.listPlans` → `AdminMembersPlansService.listPlans()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `status` (`ACTIVE|INACTIVE`), `format` (`json|rag`), `page`, `limit`, `search`
- **Response**: `ApiSuccess<AdminMembersPlanDomain[]>` with `meta` pagination and active `subscribers` count (`ADMIN.MEMBERS_PLANS_LISTED`). `?format=rag` preserves envelope with PII-redacted RAG docs.

### 2. `GET /api/v1/admin/members/plans/kpis`
- **Handler**: `AdminMembersPlansQueryController.getKpis` → `AdminMembersPlansService.getKpis()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId` (Optional UUID scoping active subscriber count)
- **Response**: `ApiSuccess<AdminMembersPlansKpisDomain>` (`totalPlans`, `activePlans`, `inactivePlans`, `totalSubscribers`, `ADMIN.MEMBERS_PLANS_KPIS_RETRIEVED`).

### 3. `GET /api/v1/admin/members/plans/pricing-rules`
- **Handler**: `AdminMembersPlansQueryController.getPricingRules` → `AdminMembersPlansService.getPricingRules()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Response**: `ApiSuccess<AdminMembersPricingRulesDomain | null>` (`ADMIN.MEMBERS_PRICING_RULES_RETRIEVED`).

### 4. `PUT /api/v1/admin/members/plans/pricing-rules`
- **Handler**: `AdminMembersPlansCommandController.upsertPricingRules` → `AdminMembersPlansService.upsertPricingRules()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersPricingRulesUpsertDto` (`shifts`, `durationTiers`, `lockerMonthlyFee`, `reservedSeatMonthlyFee`, `multiShiftDiscountPercent`, `defaultRegistrationFee`, `defaultSecurityDeposit`)
- **Behavior**: Verifies actor (`401`), upserts via partial unique index `uq_adm_lib_pricing_rules_library_id`, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminMembersPricingRulesDomain>` (`ADMIN.MEMBERS_PRICING_RULES_SAVED`).

### 5. `POST /api/v1/admin/members/plans`
- **Handler**: `AdminMembersPlansCommandController.createPlan` → `AdminMembersPlansService.createPlan()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersPlanCreateDto` (`name`, `priceMinor`, `durationLabel`, `durationDays`, optional `currency`, `features`, `shiftRatesMinor`, `multiShiftDiscount`, `branchApplicability`)
- **Behavior**: Verifies actor (`401`), validates non-blank strings and non-negative integer `shiftRatesMinor`, inserts `admin_membership_plans`, maps `23505 -> 409`, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_PLANS.CREATED`).
- **Response**: `201 Created`, `ApiSuccess<AdminMembersPlanDomain>` (`ADMIN.MEMBERS_PLAN_CREATED`).

### 6. `PATCH /api/v1/admin/members/plans/:id`
- **Handler**: `AdminMembersPlansCommandController.updatePlan` → `AdminMembersPlansService.updatePlan()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersPlanUpdateDto` (partial update incl. `status`, `branchApplicability`, `shiftRatesMinor`)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF p` (`404`), validates non-blank `name`/`durationLabel` & `shiftRatesMinor`, updates row, maps `23505 -> 409`, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_PLANS.UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminMembersPlanDomain>` (`ADMIN.MEMBERS_PLAN_UPDATED`).

### 7. `DELETE /api/v1/admin/members/plans/:id`
- **Handler**: `AdminMembersPlansCommandController.deletePlan` → `AdminMembersPlansService.deletePlan()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF p` (`404`), blocks deletion with `409` if active subscribers exist, soft-deletes via `deleted_at = clock_timestamp()`, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_PLANS.DELETED`).
- **Response**: `200 OK`, `ApiSuccess<{ deleted: boolean }>` (`ADMIN.MEMBERS_PLAN_DELETED`).

## Emitted Domain Events (Rule 50 Outbox)
- `ADMIN.MEMBERS_PLANS.CREATED`
- `ADMIN.MEMBERS_PLANS.UPDATED`
- `ADMIN.MEMBERS_PLANS.DELETED`
- `ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED`

## Consumed Events
None.

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config.ts` (`LIST`, `KPIS`, `DETAIL`, `PRICING_RULES`).
