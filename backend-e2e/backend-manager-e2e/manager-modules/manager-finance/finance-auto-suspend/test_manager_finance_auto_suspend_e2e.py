# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-auto-suspend.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/auto-suspend"


class TestManagerFinanceAutoSuspendE2E:
    """Enterprise API E2E suite for manager auto-suspend queue, suspend, and reinstate."""

    def test_invalid_tenant_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/suspend", json={}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/reinstate", json={}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_auto_suspend_queue_and_export_csv(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        csv_body = assert_envelope(requests.get(f"{ENDPOINT}/export-csv", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "Smart ID,Name,Phone" in csv_body["data"]["csv"]
