# backend-admin — API E2E Forbidden Patterns

## FORBIDDEN-1: Importing Backend Source Services or ORM Repositories
Pattern: Importing TypeORM entities, NestJS services, or database internals into `backend-e2e/`.
Consequence: Breaks black-box HTTP E2E isolation (Rule 27, Rule 112).
Rule: Rule 27, Rule 112.

## FORBIDDEN-2: Mocking Database or Auth Responses
Pattern: Stubbing HTTP clients or database queries in E2E tests.
Consequence: Produces false-green E2E tests that miss real persistence/migration regressions.
Rule: Rule 43, Rule 101.

## FORBIDDEN-3: Cross-Module Helper Imports
Pattern: Importing shared test utilities from another domain/submodule test folder.
Consequence: Violates Rule 112 Strict WET isolation.
Rule: Rule 112.

## FORBIDDEN-4: Status-Only Assertions
Pattern: Checking only `assert response.status_code == 200` without validating `ApiSuccess` envelope, `requestId` UUID, `errorCode` on errors, or persisted state.
Consequence: Violates Rule 101 test integrity.
Rule: Rule 101.

## FORBIDDEN-5: Hardcoding Production Secrets or URLs
Pattern: Committing live tokens or production URLs instead of reading `E2E_API_BASE_URL` / `ADMIN_E2E_TOKEN` / `ADMIN_E2E_GYM_ID`.
Consequence: Secret leakage and environment coupling.
Rule: Rule 33, Rule 112.
