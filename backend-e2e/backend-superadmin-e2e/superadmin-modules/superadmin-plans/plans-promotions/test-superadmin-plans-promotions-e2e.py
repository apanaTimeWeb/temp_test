# RESPONSIBILITY: Black-box API E2E tests for superadmin plans-promotions (Rule 43 & Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/plans/promotions -> Assert Envelope, ETag, Idempotency & RAG.
# MODULE: superadmin-plans-promotions
# RULE: Rule 112 — Complete E2E isolation (self-contained, zero cross-module imports)

import os
import uuid
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/plans/promotions"


def auth_headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminPlansPromotionsE2E:
    """Self-contained API E2E suite for promotion campaign endpoints."""

    def test_unauthenticated_list_returns_401_canonical_envelope(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None
        assert "requestId" in body

    def test_create_replay_and_rag_lifecycle(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        idem_key = str(uuid.uuid4())
        code = f"E2E_{idem_key[:6].upper()}"
        payload = {
            "code": code,
            "description": "E2E campaign",
            "active": True,
            "discountKind": "PERCENT",
            "discountAmountMinor": None,
            "currency": None,
            "discountPercent": 20,
            "expiresAt": "2027-12-31T23:59:59.000Z",
            "maxUses": 50,
        }
        created = requests.post(ENDPOINT, json=payload, headers=auth_headers({"Idempotency-Key": idem_key}), timeout=10)
        assert created.status_code == 201
        created_body = created.json()
        assert created_body["success"] is True
        promo_id = created_body["data"]["id"]

        replay = requests.post(ENDPOINT, json=payload, headers=auth_headers({"Idempotency-Key": idem_key}), timeout=10)
        assert replay.status_code == 201
        assert replay.headers.get("X-Cache") == "IDEMPOTENCY_HIT"

        detail = requests.get(f"{ENDPOINT}/{promo_id}", headers=auth_headers(), timeout=10)
        assert detail.status_code == 200
        assert detail.json()["data"]["code"] == code

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(), timeout=10)
        assert rag.status_code == 200
        assert code in str(rag.json()["data"])
