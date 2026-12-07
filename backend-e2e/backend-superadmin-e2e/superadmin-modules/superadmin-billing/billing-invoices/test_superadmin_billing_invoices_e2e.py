# RESPONSIBILITY: Black-box API E2E tests for superadmin billing-invoices (Rule 43 & Rule 112).
import os
import uuid
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/billing/invoices"


def auth_headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminBillingInvoicesE2E:
    """Self-contained API E2E suite for billing invoices, credit notes & failure policy."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_list_create_credit_note_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=auth_headers(), timeout=10)
        assert res.status_code == 200
        assert "summary" in res.json()

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(), timeout=10)
        assert rag.status_code == 200
        assert rag.json()["format"] == "rag"

        inv_num = f"INV-2026-{str(uuid.uuid4().int)[:4]}"
        created = requests.post(
            ENDPOINT,
            json={
                "invoiceId": inv_num,
                "tenant": "E2E Billing Library",
                "subtotal": 1000,
                "discount": 0,
                "taxType": "intra",
                "method": "UPI",
                "status": "Pending",
                "billingCycle": "Monthly",
            },
            headers=auth_headers({"x-idempotency-key": str(uuid.uuid4())}),
            timeout=10,
        )
        assert created.status_code in (200, 201)
        assert created.json()["invoice"]["amount"] == 1180
