# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin plans-promotions (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/plans/promotions -> Assert Envelope, RBAC, Validation, Idempotency, ETag & RAG.
# MODULE: superadmin-plans-promotions
# RULE: Rule 112 — Complete E2E isolation (self-contained, zero cross-module imports)

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/plans/promotions"


def _require_live():
    if not os.getenv("E2E_LIVE_SUPERADMIN"):
        pytest.skip("E2E_LIVE_SUPERADMIN not enabled")


def _auth_headers(token: str = TOKEN, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (200 <= expected_status < 300)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= 400:
        assert body["data"] is None
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestSuperadminPlansPromotionsE2E:
    """Enterprise black-box API E2E suite for promotion campaign endpoints."""

    def test_unauthenticated_list_returns_401_canonical_envelope(self):
        _require_live()
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        _require_live()
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"code": "", "description": "bad"},
            {"code": "BAD_PCT", "description": "bad", "discountKind": "PERCENT", "discountPercent": 150},
            {"code": "EXTRA", "description": "bad", "discountKind": "PERCENT", "discountPercent": 10, "extraField": True},
        ],
    )
    def test_invalid_payload_returns_400(self, bad_payload):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.post(
            ENDPOINT,
            json=bad_payload,
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_create_replay_conflict_detail_and_rag_lifecycle(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        idem_key = str(uuid4())
        code = f"E2E_{idem_key[:6].upper()}"
        payload = {
            "code": code,
            "description": "E2E campaign",
            "active": True,
            "discountKind": "PERCENT",
            "discountAmountMinor": None,
            "currency": None,
            "discountPercent": "20.0000",
            "expiresAt": "2027-12-31T23:59:59.000Z",
            "maxUses": 50,
        }
        created = requests.post(ENDPOINT, json=payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        created_body = _assert_envelope(created, HTTPStatus.CREATED)
        promo_id = created_body["data"]["id"]

        replay = requests.post(ENDPOINT, json=payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        _assert_envelope(replay, HTTPStatus.CREATED)
        assert replay.headers.get("X-Cache") == "IDEMPOTENCY_HIT"

        altered = {**payload, "description": "Mismatched payload"}
        mismatch = requests.post(ENDPOINT, json=altered, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        _assert_envelope(mismatch, HTTPStatus.CONFLICT)

        detail = requests.get(f"{ENDPOINT}/{promo_id}", headers=_auth_headers(), timeout=10)
        assert _assert_envelope(detail, HTTPStatus.OK)["data"]["code"] == code

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=_auth_headers(), timeout=10)
        rag_body = _assert_envelope(rag, HTTPStatus.OK)
        assert code in str(rag_body["data"])
