# RESPONSIBILITY: Black-box API E2E tests for superadmin api-access-keys (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/api-access/keys"


class TestSuperadminApiAccessKeysE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_issue_and_revoke_api_key(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        issued = requests.post(ENDPOINT, json={"libraryId": "lib-1", "label": "E2E Key", "scopes": ["members:read"]}, headers=headers, timeout=10)
        assert issued.status_code in (200, 201)
        key_id = issued.json()["id"]
        revoked = requests.delete(f"{ENDPOINT}/{key_id}", headers=headers, timeout=10)
        assert revoked.status_code == 200
        assert revoked.json()["status"] == "REVOKED"
