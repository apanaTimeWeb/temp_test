# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-fines-payments.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/fines-payments"


class TestManagerFinanceFinesPaymentsE2E:
    """Enterprise API E2E suite for manager fines waive & collection."""

    def test_invalid_payload_400_and_missing_fine_404(self):
        require_live()
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/waive", json={"reason": ""}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/waive", json={"reason": "Approved"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/collect", json={"mode": "CASH"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_fines_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Smart ID,Name,Fine Type" in csv_body["data"]["csv"]
