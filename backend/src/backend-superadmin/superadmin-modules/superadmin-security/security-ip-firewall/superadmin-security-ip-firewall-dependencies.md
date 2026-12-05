# superadmin-security-ip-firewall-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_security/security_ip_firewall/page.tsx`
  - API source: app/frontend_superadmin/superadmin_security/security_ip_firewall/api/superadmin_security_ip_firewall.api.ts
  - Client functions: fetchSuperadminSecurityIpFirewall, createSuperadminSecurityIpRule
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

## Phase 8 conditional security entity ownership
- Sole candidate owner: superadmin/security-ip-firewall; MASTER_DB / MASTER_GLOBAL. Candidate physical table: `superadmin_security_ip_rules`. Entity `superadmin-security-ip-firewall-ip-rule.entity.ts`; migration `1796477400001-SuperadminSecurityIpFirewall-CreateConditionalSchema.ts`.
- Same-DB read/reference dependency: core identity `public.users(id)`, required actor UUID, RESTRICT; no cross-DB FK, no sibling writes or imports. Future signed principal/RBAC, immutable audit and outbox contracts remain open.
- CIDR uses native PostgreSQL network type. Equal active networks unique regardless of rule type; overlap, trusted proxy/client IP and lockout-safe rule precedence require host contract. Client addedBy is not trusted actor identity.
- Existing entity reservation replaced with actual conditional source; not registered, no seed, all DML and TRUNCATE blocked. Rule 67 host/API freeze remains open; Rule 77 no new package.
