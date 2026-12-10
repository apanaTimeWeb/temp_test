# Superadmin superadmin-security Domain Forbidden Invariants

## What is NEVER allowed in this domain

1. **Never put controllers, services, repositories, DTOs or entities directly in `superadmin-security/`.**
   Consequence: breaks Domain Quarantine, so the AI repair unit is no longer the sub-module.
   Rule: 0A.2 item 2, Critical Structure Gate.

2. **Never create `superadmin-security/common/` or `superadmin-security/shared/`.**
   Consequence: hidden coupling across security-active-sessions, security-audit-logs, security-ip-firewall, security-login-security, security-mfa, security-overview, security-password-policy, security-threats; WET isolation lost.
   Rule: 0A.2 item 3.

3. **Never import one sub-module's service/repository/DTO from another (security-active-sessions ↔ security-audit-logs ↔ security-ip-firewall ↔ security-login-security ↔ security-mfa ↔ security-overview ↔ security-password-policy ↔ security-threats).**
   Consequence: the ZIP Guarantee and sibling isolation firewall (Gate 3) fail.
   Rule: 0A.2 item 4, 0B.

4. **Never merge two bounded contexts into one sub-module or create an "X-and-Y" domain.**
   Consequence: different entity lifecycles share one repair unit and blur ownership.
   Rule: 0A.2 item 13.

5. **Never let two sub-modules own the same table or DDL migration.**
   Consequence: conflicting migrations and unclear write ownership.
   Rule: 39A, 39B.

6. **Never register an event-registry file under `superadmin-security/`.**
   Consequence: secondary registries diverge from `src/core/event-registry.constants.ts`.
   Rule: 50 (Single Event Registry).
