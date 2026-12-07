# superadmin-security-backend-forbidden.md

1. Modifying `frontend/**` files from backend workflows is strictly forbidden.
2. Cross-submodule direct ES imports inside `superadmin-security` are forbidden (Strict WET).
3. Modifying login, password, MFA, or firewall policies without superadmin role verification is forbidden.
