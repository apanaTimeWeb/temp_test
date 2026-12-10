# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin shifts-management (Rule 43, Rule 101, Rule 112).
# MODULE: admin-shifts-management

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/shifts"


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


class TestAdminShiftsManagementE2E:
    """Enterprise API E2E suite for admin_shifts CRUD & conflict checks."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"branchId": "bad", "name": "Morning", "startTime": "06:00", "endTime": "12:00", "monthlyFeeMinor": 1000},
            {"branchId": str(uuid4()), "name": "   ", "startTime": "06:00", "endTime": "12:00", "monthlyFeeMinor": 1000},
            {"branchId": str(uuid4()), "name": "Morning", "startTime": "99:99", "endTime": "12:00", "monthlyFeeMinor": 1000},
            {"branchId": str(uuid4()), "name": "Morning", "startTime": "06:00", "endTime": "12:00", "monthlyFeeMinor": -5},
        ],
    )
    def test_invalid_shift_create_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(ENDPOINT, json=bad_payload, headers=_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_nonexistent_shift_patch_and_delete_return_404(self):
        _require_live()
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}", json={"capacity": 50}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        _assert_envelope(requests.delete(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_shift_create_duplicate_409_update_and_delete_lifecycle(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        tag = str(uuid4())[:6]
        payload = {
            "branchId": BRANCH_ID,
            "name": f"E2E Shift {tag}",
            "startTime": "06:00",
            "endTime": "12:00",
            "monthlyFeeMinor": 150000,
            "currency": "INR",
            "capacity": 45,
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        shift_id = c_body["data"]["id"]
        assert c_body["data"]["monthlyFeeMinor"] == "150000"
        assert c_body["data"]["status"] == "ACTIVE"

        dup = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        _assert_envelope(dup, HTTPStatus.CONFLICT)

        updated = requests.patch(
            f"{ENDPOINT}/{shift_id}",
            json={"capacity": 60, "status": "INACTIVE"},
            headers=_headers(),
            timeout=10,
        )
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["capacity"] == 60
        assert u_body["data"]["status"] == "INACTIVE"

        deleted = requests.delete(f"{ENDPOINT}/{shift_id}", headers=_headers(), timeout=10)
        _assert_envelope(deleted, HTTPStatus.OK)

        listed = requests.get(f"{ENDPOINT}?branchId={BRANCH_ID}", headers=_headers(), timeout=10)
        l_body = _assert_envelope(listed, HTTPStatus.OK)
        assert not any(s["id"] == shift_id for s in l_body["data"])
