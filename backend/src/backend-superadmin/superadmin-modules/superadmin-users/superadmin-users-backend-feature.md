# superadmin-users proposed domain map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- `users-directory/` — Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.
- `users-roles-permissions/` — Roles matrix owns existing role API adapter; account-security tab now represented independently.
- `users-security-accounts/` — Distinct user_security tab and security-account table. Lock, reset, MFA, revoke and temporary permissions are UI requirements only; server authority not verified.

Bounded-context ownership and Rule 67 freeze remain pending; no arbitrary count lock.
