# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin communication-notices (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/communication/notices"


class TestSuperadminCommunicationNoticesE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 date validation & RAG."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_calendar_date_returns_400_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"title": "Test Notice", "message": "Hello world", "validTill": "2026-02-31"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.get(f"{ENDPOINT}?format=rag", headers=headers, timeout=10).json()["format"] == "rag"

    def test_full_crud_and_broadcast_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
        created = requests.post(
            ENDPOINT,
            json={"title": "E2E Maintenance Notice", "message": "Scheduled maintenance tonight.", "validTill": "2026-12-31", "targetLibrariesCount": 2},
            headers=headers,
            timeout=10,
        )
        assert created.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        notice_id = created.json()["id"]

        listed = requests.get(ENDPOINT, headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert listed.status_code == HTTPStatus.OK
        assert any(item["id"] == notice_id for item in listed.json()["items"])

        updated = requests.patch(f"{ENDPOINT}/{notice_id}", json={"title": "E2E Updated Notice"}, headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}, timeout=10)
        assert updated.status_code == HTTPStatus.OK
        assert updated.json()["title"] == "E2E Updated Notice"

        broadcasted = requests.post(f"{ENDPOINT}/{notice_id}/broadcast", headers={"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}, timeout=10)
        assert broadcasted.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert "lastBroadcastAt" in broadcasted.json()

        deleted = requests.delete(f"{ENDPOINT}/{notice_id}", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert deleted.status_code == HTTPStatus.OK
        assert deleted.json()["deleted"] is True

        listed_after = requests.get(ENDPOINT, headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert not any(item["id"] == notice_id for item in listed_after.json()["items"])
