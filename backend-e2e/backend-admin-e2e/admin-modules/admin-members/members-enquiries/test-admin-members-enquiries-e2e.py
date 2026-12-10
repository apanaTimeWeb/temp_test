# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin members-enquiries (Rule 43, Rule 101, Rule 112).
# MODULE: admin-members-enquiries

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/crm"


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


class TestAdminMembersEnquiriesE2E:
    """Enterprise API E2E suite for admin_enquiries & admin_enquiry_follow_ups."""

    def test_invalid_payload_400_and_missing_id_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad", "name": "A", "phone": "123"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_enquiry_create_followup_and_status_lifecycle(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        payload = {
            "branchId": BRANCH_ID,
            "name": "E2E Prospect",
            "phone": "+919811122233",
            "preferredShift": "Morning",
            "source": "Walk-In",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        enq_id = c_body["data"]["id"]
        assert c_body["data"]["status"] == "NEW"

        fu = requests.post(
            f"{ENDPOINT}/{enq_id}/follow-ups",
            json={"followUpDate": "2026-12-08", "byStaff": "Counsellor", "remark": "Called prospect"},
            headers=_headers(),
            timeout=10,
        )
        fu_body = _assert_envelope(fu, HTTPStatus.CREATED)
        assert fu_body["data"]["byStaff"] == "Counsellor"

        updated = requests.patch(
            f"{ENDPOINT}/{enq_id}/status",
            json={"status": "FOLLOW_UP"},
            headers=_headers(),
            timeout=10,
        )
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["status"] == "FOLLOW_UP"

        detail = requests.get(f"{ENDPOINT}/{enq_id}", headers=_headers(), timeout=10)
        d_body = _assert_envelope(detail, HTTPStatus.OK)
        assert len(d_body["data"]["followUps"]) >= 1
