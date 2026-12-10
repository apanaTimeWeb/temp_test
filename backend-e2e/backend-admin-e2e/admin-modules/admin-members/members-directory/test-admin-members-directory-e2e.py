# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin members-directory (Rule 43, Rule 101, Rule 112).
# MODULE: admin-members-directory

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/members"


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


class TestAdminMembersDirectoryE2E:
    """Enterprise API E2E suite for admin_members CRUD & tenant isolation."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"branchId": "bad", "name": "Test", "email": "a@b.com", "phone": "9999999999"},
            {"branchId": str(uuid4()), "name": "   ", "email": "a@b.com", "phone": "9999999999"},
            {"branchId": str(uuid4()), "name": "Test", "email": "not-email", "phone": "9999999999"},
        ],
    )
    def test_invalid_member_returns_400(self, bad_payload):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json=bad_payload, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_missing_member_returns_404(self):
        _require_live()
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        _assert_envelope(requests.delete(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_member_create_detail_update_delete_and_tenant_isolation(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        tag = str(uuid4())[:6]
        payload = {
            "branchId": BRANCH_ID,
            "name": f"E2E Student {tag}",
            "email": f"student+{tag}@example.com",
            "phone": "+919876500112",
            "joinDate": "2026-12-01",
            "expiryDate": "2027-01-01",
            "totalPaidMinor": 150000,
            "dueFeeMinor": 0,
            "currency": "INR",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        member_id = c_body["data"]["id"]
        assert c_body["data"]["status"] == "ACTIVE"
        assert c_body["data"]["totalPaidMinor"] == "150000"

        _assert_envelope(requests.get(f"{ENDPOINT}/{member_id}", headers=_headers(str(uuid4())), timeout=10), HTTPStatus.FORBIDDEN)

        updated = requests.patch(f"{ENDPOINT}/{member_id}", json={"category": "UPSC Aspirant"}, headers=_headers(), timeout=10)
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["category"] == "UPSC Aspirant"

        deleted = requests.delete(f"{ENDPOINT}/{member_id}", headers=_headers(), timeout=10)
        _assert_envelope(deleted, HTTPStatus.OK)
        _assert_envelope(requests.get(f"{ENDPOINT}/{member_id}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)
