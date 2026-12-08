# RESPONSIBILITY: Enterprise black-box API E2E suite for manager lockers-management.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/lockers"


class TestManagerLockersManagementE2E:
    """Enterprise API E2E suite for manager lockers allotment, release, and lost-key reporting."""

    def test_invalid_payload_400_and_missing_locker_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/allot", json={"memberId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/release", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/report-lost-key", json={"fineMinor": 25000}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_lockers(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
