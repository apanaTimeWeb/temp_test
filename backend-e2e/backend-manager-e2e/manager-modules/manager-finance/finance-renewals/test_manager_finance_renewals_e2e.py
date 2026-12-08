# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-renewals.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/renewals"


class TestManagerFinanceRenewalsE2E:
    """Enterprise API E2E suite for manager membership renewals."""

    def test_invalid_payload_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/renew", json={"planId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/renew", json={"planId": str(uuid4()), "amountPaidMinor": 50000, "paymentMode": "UPI"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/reminder", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_renewals_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Smart ID,Name,Phone" in csv_body["data"]["csv"]
