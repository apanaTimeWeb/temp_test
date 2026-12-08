# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-payment-promises.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/payment-promises"


class TestManagerFinancePaymentPromisesE2E:
    """Enterprise API E2E suite for manager payment promises."""

    def test_invalid_payload_400_and_missing_promise_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"memberId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}", json={"notes": "Rescheduled"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/mark-paid", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_promises_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Smart ID,Name,Phone" in csv_body["data"]["csv"]
