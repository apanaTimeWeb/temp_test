# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin webhooks-endpoints (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/webhooks/endpoints"


class TestSuperadminWebhooksEndpointsE2E:
    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_url_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"libraryId": "lib-1", "url": "not-a-url", "events": []}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        wid = str(uuid4())
        assert requests.put(f"{ENDPOINT}/{wid}", json={"libraryId": str(uuid4()), "url": "https://example.com/hook", "events": ["member.created"]}, headers=headers, timeout=10).status_code == HTTPStatus.OK
        assert requests.patch(f"{ENDPOINT}/{wid}", json={"libraryId": str(uuid4()), "url": "https://example.com/hook", "events": ["member.created"], "enabled": False}, headers=headers, timeout=10).status_code == HTTPStatus.OK

    def test_register_ping_and_delete_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
        created = requests.post(
            ENDPOINT,
            json={"libraryId": str(uuid4()), "url": "https://example.com/e2e-hook", "events": ["member.created"], "enabled": True},
            headers=headers,
            timeout=10,
        )
        assert created.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        wh_id = created.json()["id"]

        ping = requests.post(f"{ENDPOINT}/{wh_id}/ping", headers={"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}, timeout=10)
        assert ping.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)

        deleted = requests.delete(f"{ENDPOINT}/{wh_id}", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert deleted.status_code == HTTPStatus.OK
        assert deleted.json()["deleted"] is True

        assert requests.delete(f"{ENDPOINT}/{uuid4()}", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10).status_code == HTTPStatus.NOT_FOUND
