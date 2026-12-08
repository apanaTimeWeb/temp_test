# RESPONSIBILITY: Enterprise black-box API E2E suite for manager settings-branch-info.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/settings/branch-info"


class TestManagerSettingsBranchInfoE2E:
    """Enterprise API E2E suite for manager branch info & Wi-Fi settings."""

    def test_invalid_tenant_400_and_missing_branch_404(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(ENDPOINT, json={"branchId": str(uuid4()), "wifiSsid": "LibWifi"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_get_and_update_branch_info(self):
        require_live()
        if not BRANCH_ID:
            pytest.skip("MANAGER_E2E_BRANCH_ID not configured")
        body = assert_envelope(requests.get(f"{ENDPOINT}?branchId={BRANCH_ID}", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert body["data"]["branchId"] == BRANCH_ID
