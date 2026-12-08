# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-collect-fee.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/collect-fee"


class TestManagerFinanceCollectFeeE2E:
    """Enterprise API E2E suite for manager fee collection."""

    def test_invalid_payload_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"memberId": "bad", "amountMinor": 0}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(ENDPOINT, json={"memberId": str(uuid4()), "amountMinor": 50000, "mode": "CASH"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.get(f"{ENDPOINT}/student/{uuid4()}/plan", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_lookup_and_payment_modes(self):
        require_live()
        modes = assert_envelope(requests.get(f"{ENDPOINT}/payment-modes", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "CASH" in modes["data"] and "UPI" in modes["data"]
        url = f"{ENDPOINT}/lookup?branchId={BRANCH_ID}" if BRANCH_ID else f"{ENDPOINT}/lookup"
        lookup = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(lookup["data"], list)
