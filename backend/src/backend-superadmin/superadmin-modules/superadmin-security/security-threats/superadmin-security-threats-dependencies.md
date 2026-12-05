# superadmin-security-threats-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_security/security_threats/page.tsx`
  - API source: app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api.ts
  - Client functions: fetchSuperadminSecurityThreats, createSuperadminSecurityThreat
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

## Phase 8 conditional security entity ownership
- Sole candidate owner: superadmin/security-threats; MASTER_DB / MASTER_GLOBAL. Candidate physical table: `superadmin_security_threat_records`. Entity `superadmin-security-threats-threat-record.entity.ts`; migration `1796477400005-SuperadminSecurityThreats-CreateConditionalSchema.ts`.
- Same-DB read/reference dependency: core identity `public.users(id)`, required actor UUID, RESTRICT; no cross-DB FK, no sibling writes or imports. Future signed principal/RBAC, immutable audit and outbox contracts remain open.
- Candidate incident record, distinct from immutable core audit and login evidence; reporting actor not a verified detector. Category/severity/status vocabulary and transitions remain unfrozen, no automatic threat claims or destructive actions.
- Existing entity reservation replaced with actual conditional source; not registered, no seed, all DML and TRUNCATE blocked. Rule 67 host/API freeze remains open; Rule 77 no new package.
