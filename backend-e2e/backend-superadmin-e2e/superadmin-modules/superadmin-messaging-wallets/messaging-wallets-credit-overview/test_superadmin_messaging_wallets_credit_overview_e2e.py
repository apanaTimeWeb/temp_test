# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin messaging-wallets-credit-overview (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/messaging-wallets/credit-overview -> Assert Envelope, RBAC & Channel Projections.
# MODULE: superadmin-messaging-wallets-credit-overview
# RULE: Rule 112 — Complete E2E isolation

from http import HTTPStatus
import os
from uuid import UUID
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/messaging-wallets/credit-overview"


def _auth_headers(token: str = TOKEN) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    return body


class TestSuperadminMessagingWalletsCreditOverviewE2E:
    """Enterprise black-box API E2E suite for messaging wallets credit overview."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    def test_get_wallet_credit_projection(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(), timeout=10)
        assert res.status_code == HTTPStatus.OK, res.text
        body = res.json()
        assert "channels" in body or ("data" in body and "channels" in body["data"])
