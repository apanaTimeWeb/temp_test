# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin api-access-keys (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/api-access/keys"


class TestSuperadminApiAccessKeysE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_empty_scopes_400_and_revoke_missing_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"libraryId": "lib-1", "label": "ab", "scopes": []}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.delete(f"{ENDPOINT}/{uuid4()}", headers=headers, timeout=10).status_code == HTTPStatus.NOT_FOUND

    def test_issue_rotate_and_revoke_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
        issued = requests.post(
            ENDPOINT,
            json={"libraryId": "platform-global", "label": "E2E Integration Key", "scopes": ["read"]},
            headers=headers,
            timeout=10,
        )
        assert issued.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        key_id = issued.json()["id"]

        rotated = requests.post(f"{ENDPOINT}/{key_id}/rotate", headers={"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}, timeout=10)
        assert rotated.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert rotated.json()["id"] == key_id

        revoked = requests.delete(f"{ENDPOINT}/{key_id}", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert revoked.status_code == HTTPStatus.OK
        assert revoked.json()["status"] == "REVOKED"
