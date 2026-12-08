# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin libraries-onboarding-setup (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/libraries/onboarding -> Assert Envelope, RBAC, Validation & Save Step Lifecycle.
# MODULE: superadmin-libraries-onboarding-setup
# RULE: Rule 112 — Complete E2E isolation

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
LIBRARY_ID = os.getenv("SUPERADMIN_E2E_LIBRARY_ID", "00000000-0000-4000-8000-000000000101")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/libraries/onboarding"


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


class TestSuperadminLibrariesOnboardingSetupE2E:
    """Enterprise black-box API E2E suite for library onboarding setup."""

    def test_unauthenticated_returns_401(self):
        _require_live()
        res = requests.get(f"{ENDPOINT}/{LIBRARY_ID}", timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        _require_live()
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(f"{ENDPOINT}/{LIBRARY_ID}", headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    def test_invalid_step_save_returns_400(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.post(
            f"{ENDPOINT}/save",
            json={"libraryId": "", "step": -1},
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_fetch_and_save_onboarding_step_lifecycle(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        idem_key = str(uuid4())
        saved = requests.post(
            f"{ENDPOINT}/save",
            json={
                "libraryId": LIBRARY_ID,
                "step": 1,
                "branchDetails": {"name": "E2E Onboarding Library", "address": "12 MG Road, Lucknow", "city": "Lucknow"},
            },
            headers=_auth_headers(extra={"Idempotency-Key": idem_key}),
            timeout=10,
        )
        assert saved.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        _assert_envelope(saved, saved.status_code)

        state = requests.get(f"{ENDPOINT}/{LIBRARY_ID}", headers=_auth_headers(), timeout=10)
        _assert_envelope(state, HTTPStatus.OK)
