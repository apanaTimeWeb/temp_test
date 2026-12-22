# Manager assets-register Forbidden Operations

1. **DO NOT** insert invalid enum literal `'WORKING'` (or `'UNDER_MAINTENANCE'`) directly into `public.admin_assets.status`; always map through `MANAGER_ASSET_REGISTER_STATUS_MAP` and cast `::public.admin_assets_status_enum`.
2. **DO NOT** cast `purchase_cost_minor` or `current_book_value_minor` to `double precision` or floating-point numbers; always select `::text` and convert via `parseSafeMinorInt` (`BigInt`).
3. **DO NOT** bypass JWT `libraryId`, `actorId`, or `branchId` scope; client `branchId` must throw `403` when conflicting with JWT `branchId`, and `branchBelongsToLibrary` must pass before `INSERT`.
4. **DO NOT** accept client-supplied `name > 120`, `category > 64`, or `locationWithinBranch > 120` (live PG column limits).
5. **DO NOT** import sibling submodules (`assets-maintenance`), `backend-admin` services/repositories, or duplicate `admin_assets` entity/migration DDL in `backend-manager`.
6. **DO NOT** skip `audit_logs` or `outbox_events` inside `createAsset`, `updateAsset`, or `deleteAsset` transactions, and do NOT emit unregistered `manager.assets.register.*` event strings.
7. **DO NOT** export unbounded CSV or skip formula-injection sanitization (`escapeCsvCell`).
8. **DO NOT** use raw numeric HTTP statuses, unsafe `any`, `@ts-ignore`, `@ts-nocheck`, or silently swallow DB failures into `0` / `[]` / `success: true`.
9. **DO NOT** rewrite applied migrations or reset existing user databases.
10. **DO NOT** exceed Rule 75 file line limits or add Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
