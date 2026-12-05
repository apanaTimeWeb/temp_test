# superadmin-security-password-policy-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_security/security_password_policy/page.tsx`
  - API source: app/frontend_superadmin/superadmin_security/security_password_policy/api/superadmin_security_password_policy.api.ts
  - Client functions: fetchSuperadminSecurityPasswordPolicy, updateSuperadminSecurityPasswordPolicy
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

## Phase 8 conditional security entity ownership
- Sole candidate owner: superadmin/security-password-policy; MASTER_DB / MASTER_GLOBAL. Candidate physical table: `superadmin_security_password_policies`. Entity `superadmin-security-password-policy-password-policy.entity.ts`; migration `1796477400003-SuperadminSecurityPasswordPolicy-CreateConditionalSchema.ts`.
- Same-DB read/reference dependency: core identity `public.users(id)`, required actor UUID, RESTRICT; no cross-DB FK, no sibling writes or imports. Future signed principal/RBAC, immutable audit and outbox contracts remain open.
- One platform singleton. API declares upper/symbol/minLength/expiryDays; requireNumbers UI state is not in network DTO, NULL is unresolved, not false. UI range is not an approved password security baseline or forced expiry enforcement.
- Existing entity reservation replaced with actual conditional source; not registered, no seed, all DML and TRUNCATE blocked. Rule 67 host/API freeze remains open; Rule 77 no new package.
