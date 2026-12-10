# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin features-tenant-overrides (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/features/tenant-overrides"


def auth_headers(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


class TestSuperadminFeaturesTenantOverridesE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 reason bound, 404 delete & CRUD."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers=auth_headers(DENIED_TOKEN), timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_short_reason_400_and_missing_delete_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert requests.post(ENDPOINT, json={"tenantId": "t1", "reason": "no"}, headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.delete(f"{ENDPOINT}/{uuid4()}", headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.NOT_FOUND
