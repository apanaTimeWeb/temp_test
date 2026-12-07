# RESPONSIBILITY: Black-box API E2E tests for superadmin webhooks-endpoints (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/webhooks/endpoints"


class TestSuperadminWebhooksEndpointsE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_register_and_list_endpoints(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.post(ENDPOINT, json={"libraryId": "lib-1", "url": "https://example.org/hook", "events": ["INVOICE.PAID"], "enabled": True}, headers=headers, timeout=10)
        assert res.status_code in (200, 201)
        assert res.json()["enabled"] is True
