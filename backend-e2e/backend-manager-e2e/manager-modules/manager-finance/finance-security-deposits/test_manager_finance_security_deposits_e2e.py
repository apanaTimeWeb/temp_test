# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-security-deposits.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/security-deposits"


class TestManagerFinanceSecurityDepositsE2E:
    """Enterprise API E2E suite for manager security deposits deduction & refund."""

    def test_invalid_deduction_400_and_missing_deposit_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/deduct", json={"deductionAmountMinor": 0, "reason": ""}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/deduct", json={"deductionAmountMinor": 5000, "reason": "Key damage"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/refund", json={}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_deposits_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Smart ID,Name,Deposit" in csv_body["data"]["csv"]
