# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin finance-referrals (Rule 43, Rule 101, Rule 112).
# MODULE: admin-finance-referrals

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
MEMBER_ID = os.getenv("ADMIN_E2E_MEMBER_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/finance/referrals"


def _require_live():
    if not os.getenv("E2E_LIVE_ADMIN"):
        pytest.skip("E2E_LIVE_ADMIN not enabled")


def _headers(library_id: str | None = LIBRARY_ID) -> dict[str, str]:
    h = {"Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
    if TOKEN:
        h["Authorization"] = f"Bearer {TOKEN}"
    if library_id is not None:
        h["x-library-id"] = library_id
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


class TestAdminFinanceReferralsE2E:
    """Enterprise API E2E suite for admin_referrals & admin_referral_payout_vouchers."""

    def test_invalid_referral_400_and_missing_voucher_conflict(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad", "bonusEarnedMinor": -1}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.post(f"{ENDPOINT}/{uuid4()}/vouchers", json={"amountMinor": 1000}, headers=_headers(), timeout=10), HTTPStatus.CONFLICT)

    def test_referral_create_and_voucher_redemption_with_overdraw_409(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID required")
        member_id = MEMBER_ID
        if not member_id:
            tag = str(uuid4())[:6]
            m_res = requests.post(
                f"{BASE_URL}/api/v1/admin/members",
                json={
                    "branchId": BRANCH_ID,
                    "name": f"E2E RefMember {tag}",
                    "email": f"refm+{tag}@library.in",
                    "phone": "+919876500112",
                    "joinDate": "2026-12-01",
                    "expiryDate": "2027-01-01",
                    "totalPaidMinor": 150000,
                    "dueFeeMinor": 0,
                    "currency": "INR",
                },
                headers=_headers(),
                timeout=10,
            )
            member_id = _assert_envelope(m_res, HTTPStatus.CREATED)["data"]["id"]
        created = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "referrerMemberId": member_id,
                "referredMemberNames": ["Referred Student A"],
                "bonusEarnedMinor": 50000,
                "currency": "INR",
            },
            headers=_headers(),
            timeout=10,
        )
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        ref_id = c_body["data"]["id"]
        assert c_body["data"]["balanceMinor"] == "50000"

        _assert_envelope(requests.get(ENDPOINT, headers=_headers(), timeout=10), HTTPStatus.OK)

        v1 = requests.post(
            f"{ENDPOINT}/{ref_id}/vouchers",
            json={"amountMinor": 20000, "mode": "FEE_ADJUSTMENT", "authorizedBy": "E2E Admin"},
            headers=_headers(),
            timeout=10,
        )
        v1_body = _assert_envelope(v1, HTTPStatus.CREATED)
        assert v1_body["data"]["amountMinor"] == "20000"

        overdraw = requests.post(
            f"{ENDPOINT}/{ref_id}/vouchers",
            json={"amountMinor": 999999},
            headers=_headers(),
            timeout=10,
        )
        _assert_envelope(overdraw, HTTPStatus.CONFLICT)
