# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin notifications-templates (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/notifications/templates"


class TestSuperadminNotificationsTemplatesE2E:
    """Enterprise API E2E suite: 401, 403 RBAC & 400 validation."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_template_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.put(ENDPOINT, json={"id": "", "name": "a", "description": "b", "defaultPriority": "INVALID"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.patch(f"{ENDPOINT}/tpl-welcome", json={"id": "tpl-welcome", "name": "Welcome", "description": "Updated template", "defaultPriority": "NORMAL"}, headers=headers, timeout=10).status_code == HTTPStatus.OK
