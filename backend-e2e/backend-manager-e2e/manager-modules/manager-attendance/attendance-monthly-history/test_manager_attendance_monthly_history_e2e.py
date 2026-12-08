# RESPONSIBILITY: Enterprise black-box API E2E suite for manager attendance-monthly-history.
from http import HTTPStatus
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/attendance/monthly-history"


class TestManagerAttendanceMonthlyHistoryE2E:
    """Enterprise API E2E suite for manager monthly attendance calendar summaries."""

    def test_invalid_month_or_tenant_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}?month=bad", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_get_monthly_history(self):
        require_live()
        url = f"{ENDPOINT}?month=2026-12" + (f"&branchId={BRANCH_ID}" if BRANCH_ID else "")
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
