# RESPONSIBILITY: Black-box API E2E tests for superadmin users-security-accounts (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/users/security-accounts"


class TestSuperadminUsersSecurityAccountsE2E:
    """Self-contained API E2E suite for user account lock & temp elevation."""

    def test_unauthenticated_lock_returns_401(self):
        res = requests.post(f"{ENDPOINT}/lock", json={"userId": "u1", "reason": "Audit test"}, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_lock_and_elevation_validation(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.post(f"{ENDPOINT}/lock", json={"userId": "u1", "reason": "Bad"}, headers=headers, timeout=10)
        assert res.status_code == 400
