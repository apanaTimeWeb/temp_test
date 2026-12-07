# RESPONSIBILITY: Black-box API E2E tests for superadmin security-login-security (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/security/login-security"


class TestSuperadminSecurityLoginSecurityE2E:
    """Self-contained API E2E suite for login security policy."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_get_and_update_policy(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.put(
            ENDPOINT,
            json={"maxFailed": 5, "lockDuration": 30, "sessionTimeout": 480, "forceLogout": True},
            headers=headers,
            timeout=10,
        )
        assert res.status_code == 200
        assert res.json()["maxFailed"] == 5
