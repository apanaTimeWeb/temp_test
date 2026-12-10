# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin plans-pricing-catalog (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/plans/catalog -> Assert Envelope, RBAC, Validation, Idempotency, ETag & RAG.
# MODULE: superadmin-plans-pricing-catalog
# RULE: Rule 112 — Complete E2E isolation (self-contained, zero cross-module imports)

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/plans/catalog"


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
    assert "passwordHash" not in res.text
    if expected_status >= 400:
        assert body["data"] is None
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


def _sample_plan_payload(suffix: str) -> dict:
    return {
        "name": f"E2E Plan {suffix}",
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
        "backupPolicy": "DAILY",
        "supportLevel": "PRIORITY",
        "tierType": "PROFESSIONAL",
        "isPopular": True,
        "active": True,
    }


class TestSuperadminPlansPricingCatalogE2E:
    """Enterprise black-box API E2E suite for pricing catalog endpoints."""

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
            {"name": ""},
            {**_sample_plan_payload("bad-curr"), "currency": "INVALID"},
            {**_sample_plan_payload("extra"), "unexpectedField": "forbidden"},
        ],
    )
    def test_invalid_or_non_strict_payload_returns_400(self, bad_payload):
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

    def test_nonexistent_plan_returns_404(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(f"{ENDPOINT}/{uuid4()}", headers=_auth_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.NOT_FOUND)

    def test_create_idempotent_replay_update_etag_and_rag_lifecycle(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        idem_key = str(uuid4())
        payload = _sample_plan_payload(idem_key[:8])

        created = requests.post(ENDPOINT, json=payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        created_body = _assert_envelope(created, HTTPStatus.CREATED)
        plan_id = created_body["data"]["id"]
        assert created.headers.get("ETag") == '"0"'

        # Idempotent replay
        replay = requests.post(ENDPOINT, json=payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        _assert_envelope(replay, HTTPStatus.CREATED)
        assert replay.headers.get("X-Cache") == "IDEMPOTENCY_HIT"

        # Payload mismatch with same Idempotency-Key -> 409
        altered = {**payload, "name": f"E2E Altered {uuid4().hex[:6]}"}
        mismatch = requests.post(ENDPOINT, json=altered, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        _assert_envelope(mismatch, HTTPStatus.CONFLICT)

        # Detail read & pagination
        detail = requests.get(f"{ENDPOINT}/{plan_id}", headers=_auth_headers(), timeout=10)
        detail_body = _assert_envelope(detail, HTTPStatus.OK)
        assert detail_body["data"]["name"] == payload["name"]

        # Update with If-Match + stale ETag conflict
        updated_payload = {**payload, "name": f"E2E Updated {uuid4().hex[:6]}"}
        updated = requests.put(
            f"{ENDPOINT}/{plan_id}",
            json=updated_payload,
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4()), "If-Match": '"0"'}),
            timeout=10,
        )
        _assert_envelope(updated, HTTPStatus.OK)
        stale = requests.put(
            f"{ENDPOINT}/{plan_id}",
            json=updated_payload,
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4()), "If-Match": '"0"'}),
            timeout=10,
        )
        assert stale.status_code in (HTTPStatus.CONFLICT, HTTPStatus.PRECONDITION_FAILED)

        # RAG projection
        rag = requests.get(f"{ENDPOINT}?format=rag", headers=_auth_headers(), timeout=10)
        assert rag.status_code == HTTPStatus.OK, rag.text
        assert len(rag.text.strip()) > 0
