# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin finance-refunds (Rule 43, Rule 101, Rule 112).
# MODULE: admin-finance-refunds

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
GYM_ID = os.getenv("ADMIN_E2E_GYM_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
MEMBER_ID = os.getenv("ADMIN_E2E_MEMBER_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/finance/refunds"


def _require_live():
    if not os.getenv("E2E_LIVE_ADMIN"):
        pytest.skip("E2E_LIVE_ADMIN not enabled")


def _headers(gym_id: str | None = GYM_ID) -> dict[str, str]:
    h = {"Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
    if TOKEN:
        h["Authorization"] = f"Bearer {TOKEN}"
    if gym_id is not None:
        h["x-library-id"] = gym_id
    return h


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (200 <= expected_status < 300)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if body.get("requestId") is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= 400:
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestAdminFinanceRefundsE2E:
    """Enterprise API E2E suite for admin_refunds."""

    def test_invalid_refund_400_and_missing_status_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad", "refundAmountMinor": -1}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/status", json={"status": "PROCESSED"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_refund_request_and_process_lifecycle(self):
        _require_live()
        if not BRANCH_ID or not MEMBER_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID and ADMIN_E2E_MEMBER_ID required")
        payload = {
            "branchId": BRANCH_ID,
            "memberId": MEMBER_ID,
            "refundAmountMinor": 50000,
            "currency": "INR",
            "reason": "Relocation cancellation",
            "refundMode": "UPI",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        ref_id = c_body["data"]["id"]
        assert c_body["data"]["status"] == "PENDING"

        processed = requests.patch(f"{ENDPOINT}/{ref_id}/status", json={"status": "PROCESSED"}, headers=_headers(), timeout=10)
        p_body = _assert_envelope(processed, HTTPStatus.OK)
        assert p_body["data"]["status"] == "PROCESSED"
