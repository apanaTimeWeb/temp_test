# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin users-security-accounts (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/users/security-accounts"


class TestSuperadminUsersSecurityAccountsE2E:
    """Enterprise API E2E suite: 401, 403 RBAC & 400 duration/reason bounds."""

    def test_unauthenticated_returns_401(self):
        res = requests.post(f"{ENDPOINT}/lock", json={"userId": "u1", "reason": "Audit lock"}, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        headers = {"Authorization": f"Bearer {DENIED_TOKEN}", "Content-Type": "application/json"}
        assert requests.post(f"{ENDPOINT}/lock", json={"userId": "u1", "reason": "Audit lock"}, headers=headers, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_bounds_validation_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(f"{ENDPOINT}/temp-elevation", json={"userId": "u1", "elevatedRole": "SuperAdmin", "durationHours": 999, "justification": "Valid reason"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
