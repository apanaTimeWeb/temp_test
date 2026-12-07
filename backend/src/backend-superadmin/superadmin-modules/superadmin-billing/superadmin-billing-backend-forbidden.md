# superadmin-billing-backend-forbidden.md

1. Modifying `frontend/**` files from backend workflows is strictly forbidden.
2. Cross-submodule direct ES imports inside `superadmin-billing` are forbidden (Strict WET).
3. Direct database writes bypassing `CorePlatformCommandPolicyService`, `CoreIdempotencyTransactionRepository`, `CoreAuditAppendRepository`, and `CoreResourceChangeOutboxRepository` are forbidden.
