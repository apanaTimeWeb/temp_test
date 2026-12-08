# RESPONSIBILITY: Enterprise black-box API E2E suite for manager attendance-absentee-report.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/attendance/absentee-report"


class TestManagerAttendanceAbsenteeReportE2E:
    """Enterprise API E2E suite for manager absentee report & parent notifications."""

    def test_invalid_min_days_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.get(f"{ENDPOINT}?minDays=0", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/notify-parent", json={}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_absentees(self):
        require_live()
        url = f"{ENDPOINT}?minDays=1" + (f"&branchId={BRANCH_ID}" if BRANCH_ID else "")
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
