# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin users-roles-permissions (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/users/roles-permissions"


class TestSuperadminUsersRolesPermissionsE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 validation & matrix update."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_short_role_name_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"name": "A", "description": "no"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        role_name = f"E2ERole{str(uuid4())[:6]}"
        c_res = requests.post(ENDPOINT, json={"name": role_name, "description": "E2E test role"}, headers={**headers, "Idempotency-Key": str(uuid4())}, timeout=10)
        assert c_res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        role_key = c_res.json()["roleKey"]
        assert requests.put(f"{ENDPOINT}/matrix", json={"roleKey": role_key, "permissions": {"members": {"view": True}}}, headers=headers, timeout=10).status_code == HTTPStatus.OK
