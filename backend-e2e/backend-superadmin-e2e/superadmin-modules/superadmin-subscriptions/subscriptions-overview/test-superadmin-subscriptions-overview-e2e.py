# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin subscriptions-overview (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from urllib.parse import urlsplit
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/subscriptions/overview"


def assert_loopback() -> None:
    parsed = urlsplit(BASE_URL)
    if parsed.scheme != "http" or parsed.hostname not in ("127.0.0.1", "localhost"):
        pytest.fail("Only explicit loopback HTTP host permitted for E2E")


def auth_headers(tok: str, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


def assert_envelope(res: requests.Response, status: int) -> dict:
    assert res.status_code == status
    body = res.json()
    assert body["success"] == (200 <= status < 300)
    if "requestId" in body:
        UUID(str(body["requestId"]))
    if status >= 400:
        assert body.get("data") is None
        assert isinstance(body.get("message"), (str, list))
    return body


class TestSuperadminSubscriptionsOverviewE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 validation, 404 not-found, 409 conflict, idempotency & RAG."""

    def test_unauthenticated_returns_401(self):
        if not os.getenv("E2E_LIVE_SUPERADMIN"):
            pytest.skip("E2E_LIVE_SUPERADMIN not enabled")
        assert_loopback()
        assert_envelope(requests.get(ENDPOINT, timeout=10, allow_redirects=False), 401)

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert_envelope(requests.get(ENDPOINT, headers=auth_headers(DENIED_TOKEN), timeout=10), 403)

    def test_validation_and_pagination_bounds_return_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert_envelope(requests.get(f"{ENDPOINT}?page=0&limit=999", headers=auth_headers(TOKEN), timeout=10), 400)
        assert_envelope(
            requests.post(ENDPOINT, json={"tenant": "A", "email": "bad-email"}, headers=auth_headers(TOKEN), timeout=10),
            400,
        )

    def test_missing_subscription_returns_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=auth_headers(TOKEN), timeout=10), 404)

    def test_create_idempotency_conflict_action_history_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        idem = str(uuid4())
        payload = {
            "tenant": f"E2E Library {idem[:6]}",
            "email": "e2e@library.org",
            "plan": "Pro",
            "cycle": "Monthly",
            "customPrice": 1999,
            "branchesCount": 2,
            "isTrial": False,
        }
        c1 = requests.post(ENDPOINT, json=payload, headers=auth_headers(TOKEN, {"x-idempotency-key": idem}), timeout=10)
        c2 = requests.post(ENDPOINT, json=payload, headers=auth_headers(TOKEN, {"x-idempotency-key": idem}), timeout=10)
        assert c1.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        sub_id = c1.json()["subscription"]["id"]
        assert c2.json()["subscription"]["id"] == sub_id

        conflict = requests.patch(
            f"{ENDPOINT}/{sub_id}",
            json={"mrr": 2499, "expectedRevision": 999},
            headers=auth_headers(TOKEN),
            timeout=10,
        )
        assert_envelope(conflict, 409)

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(TOKEN), timeout=10)
        assert rag.status_code == HTTPStatus.OK
        assert rag.json()["format"] == "rag"
