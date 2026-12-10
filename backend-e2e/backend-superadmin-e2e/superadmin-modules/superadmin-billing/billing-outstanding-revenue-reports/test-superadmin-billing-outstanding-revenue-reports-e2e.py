# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin billing-outstanding-revenue-reports (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/billing/outstanding-revenue-reports"


class TestSuperadminBillingOutstandingRevenueReportsE2E:
    """Enterprise API E2E suite: 401, 403 RBAC & aging bucket invariants."""

    def test_unauthenticated_returns_401(self):
        if not os.getenv("E2E_LIVE_SUPERADMIN"):
            pytest.skip("E2E_LIVE_SUPERADMIN not enabled")
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_get_aging_projection_invariants(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(ENDPOINT, headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == HTTPStatus.OK
        proj = res.json()["projection"]
        assert proj["totalOutstandingAmount"] >= 0
        assert all(k in proj for k in ("bucket0To7Days", "bucket8To30Days", "bucket31To60Days", "bucket60PlusDays"))
