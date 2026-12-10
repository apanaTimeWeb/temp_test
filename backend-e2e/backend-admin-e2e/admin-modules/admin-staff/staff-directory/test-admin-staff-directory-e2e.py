# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin staff-directory (Rule 43, Rule 101, Rule 112).
# MODULE: admin-staff-directory

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/staff_users"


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


class TestAdminStaffDirectoryE2E:
    """Enterprise API E2E suite for admin_staff CRUD & conflict checks."""

    def test_invalid_staff_400_and_missing_id_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_staff_create_duplicate_409_update_and_delete(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        tag = str(uuid4())[:6]
        payload = {
            "branchId": BRANCH_ID,
            "name": f"E2E Staff {tag}",
            "username": f"staff_{tag}",
            "email": f"staff+{tag}@library.in",
            "phone": "+919876543211",
            "roleLabel": "Manager",
            "baseSalaryMinor": "2500000",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        staff_id = c_body["data"]["id"]

        dup = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        _assert_envelope(dup, HTTPStatus.CONFLICT)

        updated = requests.patch(f"{ENDPOINT}/{staff_id}", json={"baseSalaryMinor": "2800000"}, headers=_headers(), timeout=10)
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["baseSalaryMinor"] == "2800000"

        deleted = requests.delete(f"{ENDPOINT}/{staff_id}", headers=_headers(), timeout=10)
        _assert_envelope(deleted, HTTPStatus.OK)
