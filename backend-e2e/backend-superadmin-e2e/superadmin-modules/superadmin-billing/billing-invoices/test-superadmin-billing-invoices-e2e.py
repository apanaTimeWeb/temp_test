# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin billing-invoices (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/billing/invoices"


def auth_headers(tok: str, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminBillingInvoicesE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400 GST/payload, 404 detail, 409 duplicate, credit note & RAG."""

    def test_unauthenticated_returns_401(self):
        if not os.getenv("E2E_LIVE_SUPERADMIN"):
            pytest.skip("E2E_LIVE_SUPERADMIN not enabled")
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers=auth_headers(DENIED_TOKEN), timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_invoice_and_missing_id_return_400_and_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert requests.post(ENDPOINT, json={"invoiceId": "BAD", "subtotal": -10}, headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert requests.get(f"{ENDPOINT}/{uuid4()}", headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.NOT_FOUND

    def test_create_duplicate_409_credit_note_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        inv_num = f"INV-2026-{str(uuid4().int)[:4]}"
        payload = {
            "invoiceId": inv_num,
            "libraryId": str(uuid4()),
            "tenant": "E2E Billing Library",
            "subtotal": 1000,
            "discount": 0,
            "taxType": "intra",
            "method": "UPI",
            "status": "Pending",
            "billingCycle": "Monthly",
        }
        c1 = requests.post(ENDPOINT, json=payload, headers=auth_headers(TOKEN, {"x-idempotency-key": str(uuid4())}), timeout=10)
        assert c1.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert c1.json()["invoice"]["amount"] == 1180

        dup = requests.post(ENDPOINT, json=payload, headers=auth_headers(TOKEN, {"x-idempotency-key": str(uuid4())}), timeout=10)
        assert dup.status_code == HTTPStatus.CONFLICT

        p_res = requests.patch(f"{ENDPOINT}/{inv_num}", json={"method": "Card", "gateway": "Razorpay"}, headers=auth_headers(TOKEN), timeout=10)
        assert p_res.status_code == HTTPStatus.OK

        cn = requests.post(
            f"{ENDPOINT}/credit-notes",
            json={"invoiceId": inv_num, "creditAmount": 1180, "reason": "E2E full refund"},
            headers=auth_headers(TOKEN),
            timeout=10,
        )
        assert cn.status_code in (HTTPStatus.OK, HTTPStatus.CREATED)
        assert cn.json()["invoice"]["status"] == "Refunded"

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(TOKEN), timeout=10)
        assert rag.status_code == HTTPStatus.OK
        assert rag.json()["format"] == "rag"

        fp_res = requests.put(
            f"{ENDPOINT}/failure-policy",
            json={
                "maxRetries": 3,
                "retryIntervalHours": 24,
                "graceDaysBeforeSuspension": 5,
                "autoSuspendOnFinalFailure": True,
                "notifyWhatsappOnFailure": True,
                "notifyEmailOnFailure": True,
            },
            headers=auth_headers(TOKEN),
            timeout=10,
        )
        assert fp_res.status_code == HTTPStatus.OK
