# RESPONSIBILITY: Black-box API E2E tests for superadmin usage-quota-requests (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/usage/quota-requests"


class TestSuperadminUsageQuotaRequestsE2E:
    """Self-contained API E2E suite for quota increase requests."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_list_kpis_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}/kpis", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == 200
        assert "pendingCount" in res.json()
        rag = requests.get(f"{ENDPOINT}?format=rag", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert rag.status_code == 200
        assert rag.json()["format"] == "rag"
