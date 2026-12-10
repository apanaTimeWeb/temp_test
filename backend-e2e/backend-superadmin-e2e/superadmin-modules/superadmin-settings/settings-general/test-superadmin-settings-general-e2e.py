# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin settings-general (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/settings/general"


class TestSuperadminSettingsGeneralE2E:
    """Enterprise API E2E suite: 401, 403 RBAC & 400 currency/email validation."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_email_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.put(ENDPOINT, json={"platformName": "", "supportEmail": "bad", "currency": "BTC", "timezone": "UTC"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.patch(ENDPOINT, json={"platformName": "LibraryOS", "supportEmail": "support@libraryos.in", "currency": "INR (₹)", "timezone": "Asia/Kolkata"}, headers=headers, timeout=10).status_code == HTTPStatus.OK
        assert requests.post(f"{ENDPOINT}/reset", json={}, headers={**headers, "Idempotency-Key": str(uuid4())}, timeout=10).status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
