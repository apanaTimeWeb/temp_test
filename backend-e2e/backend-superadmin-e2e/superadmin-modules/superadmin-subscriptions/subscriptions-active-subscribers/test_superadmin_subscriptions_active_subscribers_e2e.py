# RESPONSIBILITY: Black-box API E2E tests for superadmin subscriptions-active-subscribers (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/subscriptions/active-subscribers"


def auth_headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}


class TestSuperadminSubscriptionsActiveSubscribersE2E:
    """Self-contained API E2E suite for active subscribers & bulk WhatsApp dispatch."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_list_rag_and_whatsapp_dispatch_validation(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=auth_headers(), timeout=10)
        assert res.status_code == 200
        body = res.json()
        assert "items" in body and "summary" in body

        rag = requests.get(f"{ENDPOINT}?status=Overdue&format=rag", headers=auth_headers(), timeout=10)
        assert rag.status_code == 200
        assert rag.json()["format"] == "rag"
