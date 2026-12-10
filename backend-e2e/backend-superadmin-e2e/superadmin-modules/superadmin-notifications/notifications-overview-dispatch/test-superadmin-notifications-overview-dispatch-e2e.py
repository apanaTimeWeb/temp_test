# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin notifications-overview-dispatch (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/notifications/overview-dispatch"


class TestSuperadminNotificationsOverviewDispatchE2E:
    """Enterprise API E2E suite: 401, 403 RBAC & 400 empty channels check."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_empty_channels_returns_400(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"category": "PAYMENT_REMINDER", "title": "Reminder", "message": "Long enough message", "targetScope": "GLOBAL", "channels": []}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST

    def test_dispatch_and_retry_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
        dispatched = requests.post(
            ENDPOINT,
            json={
                "category": "PAYMENT_REMINDER",
                "title": "E2E Payment Reminder",
                "message": "Your subscription renewal is due soon.",
                "targetScope": "GLOBAL",
                "channels": ["EMAIL"],
                "priority": "NORMAL",
            },
            headers=headers,
            timeout=10,
        )
        assert dispatched.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        notif_id = dispatched.json()["id"]

        retried = requests.post(f"{ENDPOINT}/{notif_id}/retry", headers={"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}, timeout=10)
        assert retried.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert retried.json()["id"] == notif_id

        assert requests.post(f"{ENDPOINT}/{uuid4()}/retry", headers={"Authorization": f"Bearer {TOKEN}", "Idempotency-Key": str(uuid4())}, timeout=10).status_code == HTTPStatus.NOT_FOUND
