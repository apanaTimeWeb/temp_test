# RESPONSIBILITY: Enterprise black-box API E2E suite for manager attendance-qr-scanner.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/attendance/qr-scanner"


class TestManagerAttendanceQrScannerE2E:
    """Enterprise API E2E suite for manager QR attendance check-in/out."""

    def test_invalid_scan_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/scan", json={}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/scan", json={"memberId": str(uuid4())}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_recent_qr_scans(self):
        require_live()
        url = f"{ENDPOINT}/recent?branchId={BRANCH_ID}" if BRANCH_ID else f"{ENDPOINT}/recent"
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
