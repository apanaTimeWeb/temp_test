# RESPONSIBILITY: Enterprise black-box API E2E suite for manager seats-matrix.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/seats/matrix"


class TestManagerSeatsMatrixE2E:
    """Enterprise API E2E suite for manager seats matrix & allocations."""

    def test_invalid_payload_400_and_missing_seat_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/allocate", json={"seatId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/release", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_get_seat_matrix_and_allocations(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        matrix = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(matrix["data"], list)
        alloc = assert_envelope(requests.get(f"{ENDPOINT}/allocations", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(alloc["data"], list)
