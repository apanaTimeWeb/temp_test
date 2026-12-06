# superadmin-libraries-onboarding-setup-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/page.tsx`
  - API source: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/api/superadmin_libraries_onboarding_setup.api.ts
  - Client functions: fetchSuperadminOnboardingSetup, saveSuperadminOnboardingSetup
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.


## Remaining functional Phase 1 — explicit onboarding handoff and provisioning intent

Source commit `f16a500277288a3c5d89d4396bc7247e574f14d2`. Creator-owned unlinked onboarding draft is locked, revision checked, and linked to a new canonical DRAFT library through the shared owner in one transaction. A separate permissioned provisioning request locks the DRAFT library, validates revision, reserves a deterministic UUID-derived registry binding, and appends a REQUESTED attempt. It does not create, adopt, migrate, verify, or activate a database. Draft save does not start provisioning. No operational seats, shifts, or fee plans are copied across owners. Inspection is redacted, idempotency receipts are reauthorized, duplicate bindings fail closed, audit and outbox commit atomically. New LIBRARIES.PROVISIONING.CREATED event is metadata only, explicitly library-scoped with library ID equal to aggregate ID. No public endpoint or worker is registered; previous canonical frontend conflicts remain open. Strict isolated dependency closure compiled using temporary TypeORM shape, 155/155 emitted tests plus 6/6 separate legacy registry tests passed. Node strip-only failed on TypeScript parameter properties; rerun with transform-types passed. Nine source/test blobs match local tested files. No live DB/Redis/JWT, complete build, cumulative archive, or formal closure claimed. Evidence: `backend/database-architecture/remaining-functional-completion/phase1/handoff-provisioning-verification.json`. Next: complete active Libraries domain (verified configuration, provisioning worker and activation authority, API and host binding); do not proceed to unrelated domain while gates are unresolved.
