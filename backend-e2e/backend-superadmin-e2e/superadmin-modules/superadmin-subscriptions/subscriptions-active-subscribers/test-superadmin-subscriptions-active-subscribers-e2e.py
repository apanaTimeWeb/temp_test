# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin subscriptions-active-subscribers (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/subscriptions/active-subscribers"


def auth_headers(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


class TestSuperadminSubscriptionsActiveSubscribersE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 validation, bulk WhatsApp & RAG."""

    def test_unauthenticated_returns_401(self):
        if not os.getenv("E2E_LIVE_SUPERADMIN"):
            pytest.skip("E2E_LIVE_SUPERADMIN not enabled")
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=auth_headers(DENIED_TOKEN), timeout=10)
        assert res.status_code == HTTPStatus.FORBIDDEN

    def test_bad_filter_and_empty_whatsapp_dispatch_return_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert requests.get(f"{ENDPOINT}?limit=500", headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert (
            requests.post(
                f"{ENDPOINT}/whatsapp-dispatch",
                json={"subscriberIds": [], "templateKey": "", "message": ""},
                headers=auth_headers(TOKEN),
                timeout=10,
            ).status_code
            == HTTPStatus.BAD_REQUEST
        )

    def test_list_and_rag_contract(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=auth_headers(TOKEN), timeout=10)
        assert res.status_code == HTTPStatus.OK
        body = res.json()
        assert "items" in body and "summary" in body

        rag = requests.get(f"{ENDPOINT}?status=Overdue&format=rag", headers=auth_headers(TOKEN), timeout=10)
        assert rag.status_code == HTTPStatus.OK
        assert rag.json()["format"] == "rag"

    def test_whatsapp_dispatch_with_idempotency(self):
        if not os.getenv("E2E_LIVE_SUPERADMIN") or not TOKEN:
            pytest.skip("E2E_LIVE_SUPERADMIN or SUPERADMIN_E2E_TOKEN not configured")
        from uuid import uuid4
        headers = {**auth_headers(TOKEN), "Idempotency-Key": str(uuid4())}
        res = requests.post(
            f"{ENDPOINT}/whatsapp-dispatch",
            json={"subscriberIds": ["sub-1"], "templateKey": "RENEWAL_REMINDER", "message": "Renew today"},
            headers=headers,
            timeout=10,
        )
        assert res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
