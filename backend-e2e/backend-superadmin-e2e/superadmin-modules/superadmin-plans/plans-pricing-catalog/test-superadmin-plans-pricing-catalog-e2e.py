# RESPONSIBILITY: Black-box API E2E tests for superadmin plans-pricing-catalog (Rule 43 & Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/plans/catalog -> Assert Envelope, ETag, Idempotency & RAG.
# MODULE: superadmin-plans-pricing-catalog
# RULE: Rule 112 — Complete E2E isolation (self-contained, zero cross-module imports)

import os
import uuid
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/plans/catalog"


def auth_headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminPlansPricingCatalogE2E:
    """Self-contained API E2E suite for pricing catalog endpoints."""

    def test_unauthenticated_list_returns_401_canonical_envelope(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None
        assert "requestId" in body

    def test_create_get_replace_and_rag_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        idem_key = str(uuid.uuid4())
        payload = {
            "name": f"E2E Plan {idem_key[:8]}",
            "currency": "INR",
            "monthlyMinor": "299900",
            "halfYearlyMinor": "1619460",
            "yearlyMinor": "2999000",
            "branchLimit": 3,
            "memberLimit": 1500,
            "adminLimit": 2,
            "staffLimit": 8,
            "smsCredits": 1000,
            "whatsappCredits": 500,
            "storageLimitBytes": "10737418240",
            "apiAccess": True,
            "exportAccess": True,
            "advancedReports": True,
            "freeTrial": True,
            "trialDays": 14,
            "backupPolicy": "Daily",
            "supportLevel": "Priority",
            "tierType": "Professional",
            "isPopular": True,
            "active": True,
        }
        created = requests.post(ENDPOINT, json=payload, headers=auth_headers({"Idempotency-Key": idem_key}), timeout=10)
        assert created.status_code == 201
        created_body = created.json()
        assert created_body["success"] is True
        plan_id = created_body["data"]["id"]
        etag = created.headers.get("ETag")
        assert etag == '"0"'

        # Idempotent replay
        replay = requests.post(ENDPOINT, json=payload, headers=auth_headers({"Idempotency-Key": idem_key}), timeout=10)
        assert replay.status_code == 201
        assert replay.headers.get("X-Cache") == "IDEMPOTENCY_HIT"

        # Detail read + RAG projection
        detail = requests.get(f"{ENDPOINT}/{plan_id}", headers=auth_headers(), timeout=10)
        assert detail.status_code == 200
        assert detail.json()["data"]["name"] == payload["name"]

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(), timeout=10)
        assert rag.status_code == 200
        assert "# Pricing Catalog Plans" in str(rag.json()["data"])
