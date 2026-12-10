# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin libraries-overview (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/libraries/directory -> Assert Envelope, RBAC, Validation, Idempotency & Lifecycle.
# MODULE: superadmin-libraries-overview
# RULE: Rule 112 — Complete E2E isolation (self-contained, zero cross-module imports)

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/libraries/directory"
PLANS_ENDPOINT = f"{BASE_URL}/api/v1/superadmin/libraries/plans"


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


class TestSuperadminLibrariesOverviewE2E:
    """Enterprise black-box API E2E suite for libraries directory."""

    def test_unauthenticated_directory_returns_401(self):
        _require_live()
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        _require_live()
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"name": ""},
            {"name": "Lib", "email": "not-an-email"},
            {"name": "Lib", "email": "lib@example.com", "extraField": "forbidden"},
        ],
    )
    def test_invalid_payload_returns_400(self, bad_payload):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.post(
            ENDPOINT,
            json=bad_payload,
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_nonexistent_library_organization_returns_404(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(f"{BASE_URL}/api/v1/superadmin/libraries/{uuid4()}/organization", headers=_auth_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.NOT_FOUND)

    def test_directory_list_plans_create_update_and_status_lifecycle(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=_auth_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.OK)

        plans = requests.get(PLANS_ENDPOINT, headers=_auth_headers(), timeout=10)
        _assert_envelope(plans, HTTPStatus.OK)

        idem_key = str(uuid4())
        tag = idem_key[:8]
        create_payload = {
            "name": f"E2E Central Library {tag}",
            "code": f"LIB-{tag.upper()}",
            "city": "Lucknow",
        }
        created = requests.post(ENDPOINT, json=create_payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        created_body = _assert_envelope(created, HTTPStatus.CREATED)
        lib_id = created_body["data"]["id"]

        replay = requests.post(ENDPOINT, json=create_payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        _assert_envelope(replay, HTTPStatus.CREATED)

        updated = requests.put(
            f"{ENDPOINT}/{lib_id}",
            json={**create_payload, "city": "Kanpur"},
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4()), "If-Match": '"0"'}),
            timeout=10,
        )
        _assert_envelope(updated, HTTPStatus.OK)

        status_res = requests.put(
            f"{ENDPOINT}/{lib_id}/status",
            json={"status": "Active"},
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4()), "If-Match": '"1"'}),
            timeout=10,
        )
        assert status_res.status_code in (HTTPStatus.OK, HTTPStatus.CONFLICT)
        _assert_envelope(status_res, status_res.status_code)
