# superadmin-security-login-security-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_security/security_login_security/page.tsx`
  - API source: app/frontend_superadmin/superadmin_security/security_login_security/api/superadmin_security_login_security.api.ts
  - Client functions: fetchSuperadminSecurityLoginPolicy, updateSuperadminSecurityLoginPolicy
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

## Phase 8 conditional security entity ownership
- Sole candidate owner: superadmin/security-login-security; MASTER_DB / MASTER_GLOBAL. Candidate physical table: `superadmin_security_login_policies`. Entity `superadmin-security-login-security-login-policy.entity.ts`; migration `1796477400002-SuperadminSecurityLoginSecurity-CreateConditionalSchema.ts`.
- Same-DB read/reference dependency: core identity `public.users(id)`, required actor UUID, RESTRICT; no cross-DB FK, no sibling writes or imports. Future signed principal/RBAC, immutable audit and outbox contracts remain open.
- One platform singleton candidate; UI integer bounds in minutes. No authentication counter, lockout or token/session revocation implemented here. Existing core identity owns actual authentication and sessions.
- Existing entity reservation replaced with actual conditional source; not registered, no seed, all DML and TRUNCATE blocked. Rule 67 host/API freeze remains open; Rule 77 no new package.
