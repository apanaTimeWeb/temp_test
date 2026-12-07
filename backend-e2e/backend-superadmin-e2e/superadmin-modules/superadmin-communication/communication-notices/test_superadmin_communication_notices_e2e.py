# RESPONSIBILITY: Black-box API E2E tests for superadmin communication-notices (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/communication/notices"


class TestSuperadminCommunicationNoticesE2E:
    """Self-contained API E2E suite for platform broadcast notices."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_publish_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.post(
            ENDPOINT,
            json={"title": "E2E Maintenance Notice", "message": "Scheduled Sunday maintenance.", "validTill": "2026-12-31"},
            headers=headers,
            timeout=10,
        )
        assert res.status_code in (200, 201)
        assert res.json()["status"] == "ACTIVE"
