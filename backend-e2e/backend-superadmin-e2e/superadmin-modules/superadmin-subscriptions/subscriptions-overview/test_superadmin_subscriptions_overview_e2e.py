# RESPONSIBILITY: Black-box API E2E tests for superadmin subscriptions-overview (Rule 43 & Rule 112).
import os
import uuid
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/subscriptions/overview"


def auth_headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminSubscriptionsOverviewE2E:
    """Self-contained API E2E suite for subscriptions-overview."""

    def test_unauthenticated_list_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None

    def test_list_summary_create_idempotency_action_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=auth_headers(), timeout=10)
        assert res.status_code == 200
        body = res.json()
        assert "items" in body and "summary" in body

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(), timeout=10)
        assert rag.status_code == 200
        assert rag.json()["format"] == "rag"

        idem_key = str(uuid.uuid4())
        payload = {
            "tenant": f"E2E Library {idem_key[:6]}",
            "email": "e2e@library.org",
            "plan": "Pro",
            "cycle": "Monthly",
            "customPrice": 1999,
            "branchesCount": 2,
            "isTrial": False,
        }
        c1 = requests.post(ENDPOINT, json=payload, headers=auth_headers({"x-idempotency-key": idem_key}), timeout=10)
        c2 = requests.post(ENDPOINT, json=payload, headers=auth_headers({"x-idempotency-key": idem_key}), timeout=10)
        assert c1.status_code in (200, 201)
        assert c1.json()["subscription"]["id"] == c2.json()["subscription"]["id"]
