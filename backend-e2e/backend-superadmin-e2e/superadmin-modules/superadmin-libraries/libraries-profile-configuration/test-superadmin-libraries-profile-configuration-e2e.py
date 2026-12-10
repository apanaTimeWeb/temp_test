# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin libraries-profile-configuration (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/libraries/profile -> Assert Envelope, RBAC, Validation & Profile Update.
# MODULE: superadmin-libraries-profile-configuration
# RULE: Rule 112 — Complete E2E isolation

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/libraries/profile"


def _require_live():
    if not os.getenv("E2E_LIVE_SUPERADMIN"):
        pytest.skip("E2E_LIVE_SUPERADMIN not enabled")


def _auth_headers(token: str = TOKEN, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (200 <= expected_status < 300)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= 400:
        assert body["data"] is None
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestSuperadminLibrariesProfileConfigurationE2E:
    """Enterprise black-box API E2E suite for library profile configuration."""

    def test_unauthenticated_returns_401(self):
        _require_live()
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        _require_live()
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    def test_invalid_profile_update_returns_400(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.put(
            ENDPOINT,
            json={"unexpectedField": "forbidden"},
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_get_and_update_library_profile(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        current = requests.get(ENDPOINT, headers=_auth_headers(), timeout=10)
        _assert_envelope(current, HTTPStatus.OK)

        updated = requests.put(
            ENDPOINT,
            json={"fullName": "E2E Superadmin Updated", "email": "superadmin.e2e@libraryos.in", "phone": "+919876543210"},
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(updated, HTTPStatus.OK)

        patched = requests.patch(
            ENDPOINT,
            json={"fullName": "E2E Superadmin Patched", "email": "superadmin.e2e@libraryos.in", "phone": "+919876543210"},
            headers=_auth_headers(),
            timeout=10,
        )
        _assert_envelope(patched, HTTPStatus.OK)
