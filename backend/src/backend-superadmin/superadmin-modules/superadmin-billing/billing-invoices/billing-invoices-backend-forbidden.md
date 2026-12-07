# billing-invoices-backend-forbidden.md

1. Cross-submodule direct ES imports inside `superadmin-billing` are forbidden (Strict WET).
2. Modifying `frontend/**` files from backend workflows is forbidden.
3. Issuing credit notes exceeding invoice amount or mutating invoices without audit + outbox is forbidden.
