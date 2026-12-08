# RESPONSIBILITY: Enterprise black-box API E2E suite for manager dashboard-overview.
from http import HTTPStatus
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/dashboard/overview"


class TestManagerDashboardOverviewE2E:
    """Enterprise API E2E suite for manager dashboard overview."""

    def test_invalid_gym_or_branch_id_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}?branchId=bad", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_dashboard_overview_returns_expected_contract(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        data = body["data"]
        assert isinstance(data["kpiData"], list) and len(data["kpiData"]) == 4
        assert isinstance(data["seatData"], list)
        assert isinstance(data["actionItems"], list) and len(data["actionItems"]) == 3
        assert isinstance(data["recentAdmissions"], list)
        assert isinstance(data["recentEnquiries"], list)

    def test_missing_x_library_id_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers(None), timeout=10), HTTPStatus.BAD_REQUEST)
