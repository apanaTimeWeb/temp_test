# RESPONSIBILITY: Enterprise black-box API E2E suite for manager accounting-seat-gap-report.
from http import HTTPStatus
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/accounts/seat-gap-report"


class TestManagerAccountingSeatGapReportE2E:
    """Enterprise API E2E suite for manager shift seat-gap revenue report."""

    def test_invalid_tenant_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_get_seat_gap_report_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Shift,Timing,Capacity" in csv_body["data"]["csv"]
