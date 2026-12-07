# superadmin — Selenium UI Automation Forbidden Patterns

## FORBIDDEN-1: Using CSS Class, Tag, or XPath Fallback Locators
Pattern: `By.XPATH`, `By.CLASS_NAME`, or generic CSS selectors instead of `[data-testid='...']`.
Consequence: Breaks Rule 112 Item 9 deterministic locator contract.
Rule: Rule 112.

## FORBIDDEN-2: Using `time.sleep()` for Synchronization
Pattern: Calling `time.sleep(2)` instead of `WebDriverWait(..., 10).until(...)`.
Consequence: Flaky UI tests under varying CI load.
Rule: Rule 112.

## FORBIDDEN-3: Importing Locators or Fixtures Across Modules
Pattern: Sharing page objects or fixtures across domain/submodule test folders.
Consequence: Violates Strict WET test isolation.
Rule: Rule 112.

## FORBIDDEN-4: Asserting Internal React/Zustand State or Direct DB Rows
Pattern: Executing `driver.execute_script(...)` to read store internals or querying PostgreSQL directly from Selenium.
Consequence: Breaks black-box browser behavioral verification.
Rule: Rule 112.

## FORBIDDEN-5: Hardcoding Production URLs
Pattern: Hardcoding `https://app.example.com` instead of `os.getenv("E2E_BASE_URL", "http://localhost:3000")`.
Consequence: Environment lock-in.
Rule: Rule 33, Rule 112.
