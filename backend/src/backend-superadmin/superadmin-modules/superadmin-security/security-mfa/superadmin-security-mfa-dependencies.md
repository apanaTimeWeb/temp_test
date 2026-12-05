# superadmin-security-mfa-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_security/security_mfa/page.tsx`
  - API source: app/frontend_superadmin/superadmin_security/security_mfa/api/superadmin_security_mfa.api.ts
  - Client functions: fetchSuperadminSecurityMfa, updateSuperadminSecurityMfa
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

## Phase 8 conditional security entity ownership
- Sole candidate owner: superadmin/security-mfa; MASTER_DB / MASTER_GLOBAL. Candidate physical table: `superadmin_security_mfa_policies`. Entity `superadmin-security-mfa-mfa-policy.entity.ts`; migration `1796477400004-SuperadminSecurityMfa-CreateConditionalSchema.ts`.
- Same-DB read/reference dependency: core identity `public.users(id)`, required actor UUID, RESTRICT; no cross-DB FK, no sibling writes or imports. Future signed principal/RBAC, immutable audit and outbox contracts remain open.
- One platform singleton, proposed canonical method codes (frontend display labels require mapping). Nullable admin/step-up flags are unresolved, not false. No MFA disable, enrollment, recovery codes, secrets, challenge, grace or step-up enforcement; identity remains owner.
- Existing entity reservation replaced with actual conditional source; not registered, no seed, all DML and TRUNCATE blocked. Rule 67 host/API freeze remains open; Rule 77 no new package.
