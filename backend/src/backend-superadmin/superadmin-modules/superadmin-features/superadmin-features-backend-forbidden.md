# superadmin-features-backend-forbidden.md

1. Modifying `frontend/**` files from backend workflows is strictly forbidden.
2. Cross-submodule direct ES imports between `features-overview` and `features-tenant-overrides` are forbidden (Strict WET).
3. Toggling platform features or tenant overrides without audit + outbox + superadmin role verification is forbidden.
