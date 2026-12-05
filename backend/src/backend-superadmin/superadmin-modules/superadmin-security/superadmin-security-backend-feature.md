# superadmin-security proposed domain map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- `security-active-sessions/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-audit-logs/` — Frontend security route delegates to system audit logs. Alias traceability only; system audit remains sole API owner. No controller or duplicate table.
- `security-ip-firewall/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-login-security/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-mfa/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-overview/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-password-policy/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `security-threats/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

Bounded-context ownership and Rule 67 freeze remain pending; no arbitrary count lock.
