# Frontend Change Required — active library directory

Frontend original preserved. Source locations relative to app/frontend_superadmin/superadmin_libraries/libraries_overview/.

## Change FCR-001 — Truthful directory data and state

ID: FCR-001
Frontend file: hooks/useSuperadminLibrariesOverview.ts
Exact location: 14–94 useSuperadminLibrariesOverview
Current frontend behavior: Fixtures overlay six-field API; empty result does not clear; error:null.
Required backend-compliant behavior: Consume authoritative list and derived fields; truthful empty/loading/error; never fallback to fake values.
Architecture/security rule: 67,82A,118
Required frontend change: Replace fixture overlays; update frontend types, schemas and MSW after mutually approved complete projection.
API contract impact: GET /api/v1/superadmin/libraries/directory; six existing fields preserved; additional fields require mutual freeze.
UI/UX impact: Correct empty/error and missing values.
Migration/compatibility: No destructive migration; new DTO additive after alignment.
Blocking severity: P1
Can backend proceed without this change: NO — full directory parity blocked; core persistence source may proceed.

## Change FCR-002 — Server-side provisioning

ID: FCR-002
Frontend file: components/SuperadminLibrariesCreateAccountModal.tsx; utils/SuperadminLibrariesCreateAccountUtils.ts; components/SuperadminLibrariesOverviewPageClient.tsx
Exact location: modal 81–100; utils 65–117; PageClient 93–102
Current frontend behavior: Synthetic ID/invitation token and local timer; POST sends only four fields.
Required backend-compliant behavior: Server-issued identity, authorized resumable provisioning and single-use invitation; only actual verified readiness.
Architecture/security rule: 0G,39,67,103
Required frontend change: Replace preview submission/results with approved server contract; show draft/pending/failed/verified states; no raw secret logging.
API contract impact: Existing POST minimal fields do not authorize provisioning; full workflow endpoint/method/schema must be mutually approved, not invented here.
UI/UX impact: Real progress and invitation result.
Migration/compatibility: Draft may omit timezone; activation requires validated timezone; no migration of fixture IDs.
Blocking severity: P0
Can backend proceed without this change: NO — provisioning feature blocked until alignment; safe core schema source independent.

## Change FCR-003 — Separate lifecycle semantics

ID: FCR-003
Frontend file: hooks/useSuperadminLibrariesOverview.ts; types/SuperadminLibrariesCreateAccountTypes.ts
Exact location: hook 42; wizard 4–20, 66–75
Current frontend behavior: All non-Maintenance statuses rendered Active; business and provisioning status mixed.
Required backend-compliant behavior: Explicit approved lifecycle mapping; preserve trial/suspended/draft and actual DB readiness.
Architecture/security rule: 39,67,82A
Required frontend change: Update types/filter/status rendering and mapping after contract freeze; do not map suspended to Active.
API contract impact: GET/POST/PUT directory status; explicit semantic mapping required.
UI/UX impact: Accurate status badges and filters.
Migration/compatibility: Approved enum mapping; existing data migration review if any.
Blocking severity: P1
Can backend proceed without this change: NO — status mutation parity blocked.

## Change FCR-004 — Authorize tenant impersonation

ID: FCR-004
Frontend file: components/SuperadminLibrariesImpersonateModal.tsx
Exact location: 20–39
Current frontend behavior: Browser sessionStorage + window.open selects target.
Required backend-compliant behavior: Server-signed short-lived context after RBAC, reason/ticket validation and audit; no client-selected DataSource.
Architecture/security rule: 0G,39,67,83
Required frontend change: Remove local trust boundary; request approved server grant and use authorized session.
API contract impact: No verified impersonation API exists; future contract must be approved.
UI/UX impact: Access denied/expired handling and audit.
Migration/compatibility: Do not migrate sessionStorage or synthetic grant as authority.
Blocking severity: P0
Can backend proceed without this change: NO — sensitive access feature blocked.

## Change FCR-005 — Real branch and feature mutations

ID: FCR-005
Frontend file: components/SuperadminLibrariesOverviewPageClient.tsx; components/SuperadminLibrariesBranchManagerModal.tsx; components/SuperadminLibrariesManagerModulesModal.tsx
Exact location: PageClient 68–91; branch modal 24–51; manager modules 22–81
Current frontend behavior: Local state changes, generated branches, admin/manager switches.
Required backend-compliant behavior: Tenant branch owner and feature/RBAC authorization; logical references only across DBs.
Architecture/security rule: 0G,39A,39B,67,83
Required frontend change: Replace local persistence with frozen authorized calls; distinguish feature visibility from permission grant.
API contract impact: No verified branch/feature mutation contract for these directory controls; reconcile owning modules.
UI/UX impact: Actual saved/error state.
Migration/compatibility: No duplicate master branches; existing tenant owner data preserved.
Blocking severity: P0
Can backend proceed without this change: NO — mutation parity blocked; owner schema independent.

## Change FCR-006 — Authenticated My Profile

ID: FCR-006
Frontend file: app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationPageClient.tsx
Exact location: 65–78,93–95,297–315
Current frontend behavior: First row, personal profile, fake success after failures
Required backend-compliant behavior: Resolve authenticated identity, not arbitrary library; real error and revision
Architecture/security rule: 0G,39A,67,83
Required frontend change: Bind subject, correct profile/phone/timezone contract and success state
API contract impact: GET /api/v1/superadmin/libraries/profile; PUT /profile/{id}; mutual alignment required
UI/UX impact: Correct identity and truthful success
Migration/compatibility: No library_profiles table; core users separate from libraries
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-007 — Onboarding draft

ID: FCR-007
Frontend file: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/components/SuperadminLibrariesOnboardingSetupPageClient.tsx
Exact location: 56–95; API 15–27,34–48
Current frontend behavior: First row, no library ID, ignores unsuccessful response, save called launch
Required backend-compliant behavior: Authorize actor and optional target; select draft; distinguish save/launch
Architecture/security rule: 39A,67,103,109
Required frontend change: Explicit target/draft selection; check success; align INR minor mapping; no new launch assumed
API contract impact: GET/POST onboarding-setup; target contract requires alignment
UI/UX impact: Actual draft success/failure
Migration/compatibility: No operational seat/shift/fee rows
Blocking severity: P1
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-008 — Branch tenant/metadata

ID: FCR-008
Frontend file: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts
Exact location: 6–30,73–137,169–192
Current frontend behavior: Hardcoded tenant ID/contact/capacity fallback and generic metadata
Required backend-compliant behavior: Verified server target and typed allowlist, truthful projections
Architecture/security rule: 0G,39A,39B,67,83
Required frontend change: Remove fabricated fallbacks and unknown status coercion; authorized resource selection
API contract impact: GET/POST/PUT branches/directory; target ID not trusted routing context
UI/UX impact: Unavailable values instead of fake data
Migration/compatibility: No master branch table or fixture import
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.

## Change FCR-009 — Transfer/closure safety

ID: FCR-009
Frontend file: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts; app/frontend_superadmin/superadmin_branches/branches_overview/schemas/superadmin_branches_overview.schema.ts
Exact location: API 194–262; schema 24–38
Current frontend behavior: Generic PUT manager name/email/phone; closure trusts client memberDues
Required backend-compliant behavior: Verified user ID/RBAC, atomic assignment close/create; authoritative ledger dues and audit
Architecture/security rule: 0G,39B,41,67,83,119
Required frontend change: Align explicit command and resource selection; no client money authority
API contract impact: Generic PUT insufficient; no endpoint invented
UI/UX impact: True conflicts and permission errors
Migration/compatibility: Retain assignment history; authoritative closure
Blocking severity: P0
Can backend proceed without this change: NO — live feature parity blocked; independent schema source can proceed.
