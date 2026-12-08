# RESPONSIBILITY: Enterprise black-box API E2E suite for manager dashboard-reports.
from http import HTTPStatus
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/dashboard/reports"


class TestManagerDashboardReportsE2E:
    """Enterprise API E2E suite for manager dashboard analytics reports."""

    def test_invalid_range_or_tenant_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}?range=InvalidRange", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    @pytest.mark.parametrize("range_val", ["This Week", "This Month", "Last 30 Days"])
    def test_reports_return_all_collections(self, range_val: str):
        require_live()
        url = f"{ENDPOINT}?range={range_val}" + (f"&branchId={BRANCH_ID}" if BRANCH_ID else "")
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        data = body["data"]
        for key in (
            "kpiCards",
            "occupancyData",
            "growthData",
            "attendanceData",
            "absenteesChartData",
            "complaintsData",
            "absenteeRows",
            "conversionRows",
            "seatRows",
            "lockerRows",
            "maintenanceRows",
            "shiftProfitabilityRows",
        ):
            assert isinstance(data[key], list)
