# superadmin-libraries-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_libraries/libraries_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api.ts
  - Client functions: fetchSuperadminLibrariesDirectory, createSuperadminLibraryDirectory, updateSuperadminLibraryDirectory
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Remaining functional completion Phase 1 — Libraries Overview

Roadmap: `backend/database-architecture/remaining-functional-completion/roadmap.json`. Source commit `eb45eb560bc3dbac28859be83a92816d91991236`. Existing 75 entity candidates and prior phase evidence preserved; no schema registration or new dependency. Shared tenant-registry owns library writes; the Libraries Overview feature composes that owner and a redacted directory read repository. DRAFT create and revision-CAS name/city replace only, immutable uppercase ASCII code, no tenant provisioning, no activation, no automatic onboarding linkage, no contact data projection. Replace locks parent and refuses any existing tenant registry. Four distinct explicitly configured global platform permissions, authorized durable receipt and Redis lease, audit/outbox in the same transaction. LIBRARIES.LIBRARY.CREATED and UPDATED events require library UUID equal to aggregate ID; existing scoped/global event formats unchanged. No public route, permission seeding, live host registration, or frontend contract freeze. 129/129 isolated tests (121 regression +8 new); seven tested blobs exactly matched. Strict changed source compilation used a temporary TypeORM declaration; not a full framework build or actual DB/Redis/JWT run. Remaining Phase 1 submodules, prior open contract and owner gates, and full live integration remain pending. Evidence: `backend/database-architecture/remaining-functional-completion/phase1/libraries-overview-verification.json`.


## Remaining functional Phase 1 — pending library account and invitation

`bindLibraryAccountInvitationRuntime` replaces the account-create service reservation. `createPending(libraryId,input,key)` requires three distinct host-configured permissions for pending identity creation, role assignment and invitation issuance, including on receipt replay. Canonical identity/authorization owners use one master transaction to insert password-less non-active user, exact configured non-platform library role and digest-only invitation; audit, three registered metadata events and idempotent receipt commit atomically. `issue` covers an already assigned eligible pending user only. The dedicated 32-byte secret must be generated and held by the host; no raw token returned, email sent, username/password set, MFA enforced or account activated. Delivery, redemption, key rotation, login ID and public API contracts remain pending. All identity writers must coordinate canonical email normalization; existing email unique constraint is case-sensitive. Ten isolated tests passed with six exact source/test/policy blob matches; five runtime scenarios authored, not executed. See `backend/database-architecture/remaining-functional-completion/phase1/library-account-invitation-verification.json`.
