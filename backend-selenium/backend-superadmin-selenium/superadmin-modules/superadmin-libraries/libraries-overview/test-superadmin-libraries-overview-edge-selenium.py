# RESPONSIBILITY: Negative/edge-case browser Selenium tests for libraries_overview (Rule 112).
# FLOW: Browser -> /superadmin/superadmin_libraries/libraries_overview -> Invalid Search/Form -> Assert Empty/Error UI.
# MODULE: superadmin-libraries-overview
# RULE: Rule 112 — Complete Selenium isolation using strict [data-testid='...'] locators only

import os
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = os.getenv("E2E_BASE_URL", "http://localhost:3000")


@pytest.fixture
def driver():
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()


class TestSuperadminLibrariesOverviewEdgeUI:
    """Edge and validation flows for libraries directory."""

    def test_no_matching_search_shows_empty_state(self, driver: webdriver.Chrome):
        driver.get(f"{BASE_URL}/superadmin/superadmin_libraries/libraries_overview")
        search = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='superadmin-libraries-overview-search']"))
        )
        search.send_keys("nonexistent-library-99999")
        empty = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='superadmin-libraries-overview-empty-state']"))
        )
        assert empty.is_displayed()
