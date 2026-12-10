# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin settings-branches (Rule 43, Rule 101, Rule 112).
# MODULE: admin-settings-branches

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/settings/branches"


def _require_live():
    if not os.getenv("E2E_LIVE_ADMIN"):
        pytest.skip("E2E_LIVE_ADMIN not enabled")


def _headers(library_id: str | None = LIBRARY_ID) -> dict[str, str]:
    h = {"Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
    if TOKEN:
        h["Authorization"] = f"Bearer {TOKEN}"
    if library_id is not None:
        h["x-library-id"] = library_id
    return h


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (200 <= expected_status < 300)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if body.get("requestId") is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= 400:
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestAdminSettingsBranchesE2E:
    """Enterprise API E2E suite for admin_branch_settings."""

    def test_invalid_library_id_returns_400(self):
        _require_live()
        res = requests.get(ENDPOINT, headers=_headers("invalid-uuid"), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_nonexistent_branch_upsert_returns_404(self):
        _require_live()
        res = requests.put(
            f"{ENDPOINT}/{uuid4()}",
            json={"managerName": "Ghost", "totalCapacity": 50, "status": "ACTIVE"},
            headers=_headers(),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.NOT_FOUND)

    @pytest.mark.parametrize("bad_payload", [{"totalCapacity": -1}, {"status": "DELETED"}, {"extra": "no"}])
    def test_invalid_branch_settings_returns_400(self, bad_payload):
        _require_live()
        target_branch = BRANCH_ID or str(uuid4())
        res = requests.put(f"{ENDPOINT}/{target_branch}", json=bad_payload, headers=_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_branch_settings_upsert_and_list(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        payload = {
            "managerName": "E2E Manager",
            "timingLabel": "06:00 AM - 11:00 PM",
            "totalCapacity": 140,
            "status": "ACTIVE",
        }
        up = requests.put(f"{ENDPOINT}/{BRANCH_ID}", json=payload, headers=_headers(), timeout=10)
        up_body = _assert_envelope(up, HTTPStatus.OK)
        assert up_body["data"]["totalCapacity"] == 140
        assert up_body["data"]["timingLabel"] == "06:00 AM - 11:00 PM"

        listed = requests.get(ENDPOINT, headers=_headers(), timeout=10)
        list_body = _assert_envelope(listed, HTTPStatus.OK)
        assert any(row["branchId"] == BRANCH_ID.lower() for row in list_body["data"])
