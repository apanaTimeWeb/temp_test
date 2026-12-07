# public-auth — API E2E Forbidden Patterns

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

## FORBIDDEN-4: Raw Integer HTTP Status Codes or Status-Only Assertions
Pattern: Writing `assert res.status_code == 200` or omitting `ApiResponse` envelope / `requestId` / `errorCode` checks.
Consequence: Violates Rule 9 and Rule 101 test integrity.
Rule: Rule 9, Rule 101.

## FORBIDDEN-5: Hardcoding Production Secrets or URLs
Pattern: Committing live tokens, passwords, or production URLs instead of reading `E2E_API_BASE_URL` / synthetic test-only data.
Consequence: Secret leakage and environment coupling.
Rule: Rule 33, Rule 112.
