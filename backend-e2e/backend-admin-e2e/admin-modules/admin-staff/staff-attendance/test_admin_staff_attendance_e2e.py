# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin staff-attendance (Rule 43, Rule 101, Rule 112).
# MODULE: admin-staff-attendance

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
GYM_ID = os.getenv("ADMIN_E2E_GYM_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
STAFF_ID = os.getenv("ADMIN_E2E_STAFF_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/staff_attendance"


def _require_live():
    if not os.getenv("E2E_LIVE_ADMIN"):
        pytest.skip("E2E_LIVE_ADMIN not enabled")


def _headers(gym_id: str | None = GYM_ID) -> dict[str, str]:
    h = {"Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
    if TOKEN:
        h["Authorization"] = f"Bearer {TOKEN}"
    if gym_id is not None:
        h["x-library-id"] = gym_id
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


class TestAdminStaffAttendanceE2E:
    """Enterprise API E2E suite for staff attendance, roster & leave approvals."""

    def test_invalid_attendance_and_missing_leave_400_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/leaves/{uuid4()}/decision", json={"status": "APPROVED"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_attendance_mark_regularize_roster_and_leave_lifecycle(self):
        _require_live()
        if not BRANCH_ID or not STAFF_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID and ADMIN_E2E_STAFF_ID required")
        marked = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "staffId": STAFF_ID,
                "attendanceDate": "2026-12-07",
                "status": "LATE",
                "shiftType": "MORNING",
                "totalHours": "7.50",
            },
            headers=_headers(),
            timeout=10,
        )
        m_body = _assert_envelope(marked, HTTPStatus.CREATED)
        assert m_body["data"]["status"] == "LATE"

        reg = requests.post(
            f"{ENDPOINT}/regularize",
            json={
                "branchId": BRANCH_ID,
                "staffId": STAFF_ID,
                "attendanceDate": "2026-12-07",
                "status": "PRESENT",
                "regularizationNote": "Biometric delay verified",
            },
            headers=_headers(),
            timeout=10,
        )
        r_body = _assert_envelope(reg, HTTPStatus.OK)
        assert r_body["data"]["status"] == "PRESENT"

        leave = requests.post(
            f"{ENDPOINT}/leaves",
            json={
                "branchId": BRANCH_ID,
                "staffId": STAFF_ID,
                "fromDate": "2026-12-20",
                "toDate": "2026-12-21",
                "leaveType": "CASUAL",
                "daysCount": 2,
                "reason": "Personal work",
            },
            headers=_headers(),
            timeout=10,
        )
        l_body = _assert_envelope(leave, HTTPStatus.CREATED)
        leave_id = l_body["data"]["id"]

        dec = requests.patch(f"{ENDPOINT}/leaves/{leave_id}/decision", json={"status": "APPROVED"}, headers=_headers(), timeout=10)
        d_body = _assert_envelope(dec, HTTPStatus.OK)
        assert d_body["data"]["status"] == "APPROVED"
