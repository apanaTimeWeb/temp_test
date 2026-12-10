# superadmin-integration-entitlements / integration-entitlements-plan-access — Forbidden Anti-Patterns (Rule 78)

1. **No Cross-Module Direct Imports (Rule 0A.2 / Rule 10):** Never import services, repositories, or entities from another `superadmin-modules/*` sub-module or from `backend-admin` / `backend-manager`.
2. **No SQL or ORM Queries in Services/Controllers (Rule 7 / Rule 89):** All database queries and transactions must live strictly inside `*-repositories`.
3. **No Direct `process.env` Access (Rule 13):** Configuration must be injected via `ConfigService` or `superadmin-core` providers, never read from `process.env` inside feature modules.
4. **No Hardcoded Role Strings or Raw HTTP Numbers (Rule 9 / Rule 83):** Always use `UserRole` enum and NestJS `HttpStatus` / typed exceptions.
5. **No Mutating Endpoints Without `Idempotency-Key` (Rule 103):** All `POST`, `PUT`, and `PATCH` routes must enforce idempotency and validated DTO/Zod schemas.
6. **No `console.log`, `@ts-ignore`, or Explicit `any` (Rule 14 / Rule 18 / Rule 70):** Use structured logging and strict TypeScript types.
