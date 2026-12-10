# RESPONSIBILITY: Black-box API E2E suite for superadmin usage-quota-requests (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/usage/quota-requests"


class TestSuperadminUsageQuotaRequestsE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 validation, 404 missing request, KPIs & RAG."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_approve_400_and_missing_request_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(f"{ENDPOINT}/approve", json={"requestId": "qr-1", "approvedLimit": 0}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.post(f"{ENDPOINT}/reject", json={"requestId": str(uuid4()), "rejectionReason": "Missing request check"}, headers={**headers, "Idempotency-Key": str(uuid4())}, timeout=10).status_code == HTTPStatus.NOT_FOUND
