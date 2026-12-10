# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin support-tickets (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/support/tickets"


class TestSuperadminSupportTicketsE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400/404 transition & RAG."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers={"Authorization": f"Bearer {DENIED_TOKEN}"}, timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_bad_ticket_400_missing_transition_404_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        assert requests.post(ENDPOINT, json={"subject": "x"}, headers=headers, timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.patch(f"{ENDPOINT}/{uuid4()}/transition", json={"status": "Escalated"}, headers=headers, timeout=10).status_code == HTTPStatus.NOT_FOUND
        assert requests.get(f"{ENDPOINT}?format=rag", headers=headers, timeout=10).json()["format"] == "rag"
