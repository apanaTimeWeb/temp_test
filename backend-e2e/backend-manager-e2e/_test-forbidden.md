# Forbidden Patterns: backend-manager-e2e (Rule 112)

1. **No Cross-Module Imports:** Tests in `manager-modules/{domain}/{submodule}/` MUST NOT import helpers, fixtures, or constants from sibling sub-modules or other role E2E suites (`backend-admin-e2e`, `backend-superadmin-e2e`).
2. **No Shared Helper Directories:** `helpers/`, `utils/`, `shared/`, or `tests_data/` directories at role or domain root are strictly forbidden (Strict WET).
3. **No Database Mocking:** E2E tests MUST hit real HTTP endpoints on the isolated `library_os_test` database — never mock PostgreSQL or TypeORM.
4. **No Raw HTTP Status Integers (Rule 9):** Always use `from http import HTTPStatus` (`HTTPStatus.OK`, `HTTPStatus.CREATED`, `HTTPStatus.BAD_REQUEST`, etc.).
5. **No Dummy Assertions (Rule 101):** Never write `assert True` or empty pass-through checks.
