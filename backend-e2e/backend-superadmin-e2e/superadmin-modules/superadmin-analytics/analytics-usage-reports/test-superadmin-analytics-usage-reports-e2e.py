# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin analytics-usage-reports (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/analytics/usage-reports"


class TestSuperadminAnalyticsUsageReportsE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_usage_report_nonnegative(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(ENDPOINT, headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == HTTPStatus.OK
        assert res.json()["totalApiCalls30d"] >= 0 and res.json()["totalStorageUsedGb"] >= 0

        headers = {"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}
        p_res = requests.post(f"{ENDPOINT}/overview", json={}, headers=headers, timeout=10)
        assert p_res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        e_res = requests.post(f"{ENDPOINT}/export", json={}, headers={**headers, "Idempotency-Key": str(uuid4())}, timeout=10)
        assert e_res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert e_res.json().get("format") == "CSV"
