# RESPONSIBILITY: Negative/edge-case browser Selenium tests for plans_promotions (Rule 112).
# FLOW: Browser -> /superadmin/superadmin_plans/plans_promotions -> Invalid Promo Form -> Assert Error UI.
# MODULE: superadmin-plans-promotions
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


class TestSuperadminPlansPromotionsEdgeUI:
    """Edge and validation flows for Promo Codes & Offers."""

    def test_invalid_promo_code_shows_validation_error(self, driver: webdriver.Chrome):
        driver.get(f"{BASE_URL}/superadmin/superadmin_plans/plans_promotions")
        btn = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='superadmin-billing-billing-overview-create-promo-code-3']"))
        )
        btn.click()
        submit_btn = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='superadmin-plans-promotions-submit']"))
        )
        submit_btn.click()
        err = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='superadmin-plans-promotions-validation-error']"))
        )
        assert err.is_displayed()
