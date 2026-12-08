# RESPONSIBILITY: Enterprise black-box API E2E suite for manager seats-history.
from http import HTTPStatus
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/seats/history"


class TestManagerSeatsHistoryE2E:
    """Enterprise API E2E suite for manager seat allocation history."""

    def test_invalid_tenant_or_seat_id_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}?seatId=bad", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_list_seat_history(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
