# RESPONSIBILITY: Happy-path & edge Selenium tests for branches_overview (Rule 112).
# FLOW: Browser -> /superadmin/superadmin_branches/branches_overview -> Assert Branch Grid Visible.
# MODULE: superadmin-branches-overview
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


class TestSuperadminBranchesOverviewUI:
    """Happy-path UI flows for branches overview."""

    def test_branches_list_renders(self, driver: webdriver.Chrome):
        driver.get(f"{BASE_URL}/superadmin/superadmin_branches/branches_overview")
        el = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='superadmin-branches-overview-list']"))
        )
        assert el.is_displayed()
