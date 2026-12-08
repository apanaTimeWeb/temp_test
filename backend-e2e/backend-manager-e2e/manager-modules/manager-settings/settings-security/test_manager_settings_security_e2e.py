# RESPONSIBILITY: Enterprise black-box API E2E suite for manager settings-security.
from http import HTTPStatus
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/settings/security"


class TestManagerSettingsSecurityE2E:
    """Enterprise API E2E suite for manager security policy & fraud alerts."""

    def test_invalid_tenant_or_timeout_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(ENDPOINT, json={"sessionTimeoutMinutes": 1}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_get_and_update_security_overview(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "policy" in body["data"] and isinstance(body["data"]["recentAlerts"], list)
        updated = assert_envelope(requests.patch(ENDPOINT, json={"sessionTimeoutMinutes": 45}, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert updated["data"]["policy"]["sessionTimeoutMinutes"] == 45
