# RESPONSIBILITY: Black-box API E2E tests for superadmin support-tickets (Rule 43 & Rule 112).
import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/support/tickets"


class TestSuperadminSupportTicketsE2E:
    """Self-contained API E2E suite for support tickets."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_create_transition_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        created = requests.post(
            ENDPOINT,
            json={"libraryId": "lib-1", "tenantName": "Takshila", "category": "Billing issue", "priority": "High", "subject": "E2E invoice query"},
            headers=headers,
            timeout=10,
        )
        assert created.status_code in (200, 201)
        ticket_id = created.json()["id"]
        trans = requests.patch(f"{ENDPOINT}/{ticket_id}/transition", json={"status": "Escalated", "escalatedTo": "Billing Operations Lead"}, headers=headers, timeout=10)
        assert trans.status_code == 200
        assert trans.json()["status"] == "Escalated"
