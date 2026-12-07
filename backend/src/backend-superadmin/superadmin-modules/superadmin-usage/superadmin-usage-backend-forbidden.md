# superadmin-usage-backend-forbidden.md

1. Modifying `frontend/**` files from backend workflows is strictly forbidden.
2. Cross-submodule direct ES imports between `usage-overview` and `usage-quota-requests` are forbidden (Strict WET).
3. Approving or rejecting quota requests without `SUPERADMIN` role and permission check is forbidden.
