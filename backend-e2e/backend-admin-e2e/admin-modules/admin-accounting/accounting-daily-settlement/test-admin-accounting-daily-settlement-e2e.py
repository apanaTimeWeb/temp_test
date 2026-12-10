# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin accounting-daily-settlement (Rule 43, Rule 101, Rule 112).
# MODULE: admin-accounting-daily-settlement

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
MANAGER_ID = os.getenv("ADMIN_E2E_STAFF_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/accounts/daily-settlements"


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


class TestAdminAccountingDailySettlementE2E:
    """Enterprise API E2E suite for admin_daily_settlements."""

    def test_invalid_settlement_400_and_missing_id_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        _assert_envelope(requests.get(f"{ENDPOINT}/kpis", headers=_headers(), timeout=10), HTTPStatus.OK)

    def test_settlement_create_server_diff_calculation_and_approve(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID required")
        manager_id = MANAGER_ID
        if not manager_id:
            tag = str(uuid4())[:6]
            s_res = requests.post(
                f"{BASE_URL}/api/v1/admin/staff_users",
                json={
                    "branchId": BRANCH_ID,
                    "name": f"E2E Manager {tag}",
                    "username": f"mgr_{tag}",
                    "email": f"mgr+{tag}@library.in",
                    "phone": "+919876543211",
                    "roleLabel": "Manager",
                    "baseSalaryMinor": "2500000",
                },
                headers=_headers(),
                timeout=10,
            )
            manager_id = _assert_envelope(s_res, HTTPStatus.CREATED)["data"]["id"]

        created = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "settlementDate": "2026-12-07",
                "shiftName": f"Evening-{str(uuid4())[:4]}",
                "managerId": manager_id,
                "openingCashMinor": 100000,
                "cashCollectedMinor": 500000,
                "upiCollectedMinor": 300000,
                "expensesPaidMinor": 50000,
                "actualHandoverCashMinor": 550000,
                "currency": "INR",
            },
            headers=_headers(),
            timeout=10,
        )
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        sid = c_body["data"]["id"]
        assert c_body["data"]["expectedClosingCashMinor"] == "550000"
        assert c_body["data"]["differenceMinor"] == "0"
        assert c_body["data"]["status"] == "PENDING_APPROVAL"

        _assert_envelope(requests.get(ENDPOINT, headers=_headers(), timeout=10), HTTPStatus.OK)
        _assert_envelope(requests.get(f"{ENDPOINT}/{sid}", headers=_headers(), timeout=10), HTTPStatus.OK)

        verified = requests.patch(
            f"{ENDPOINT}/{sid}/verify",
            json={"status": "APPROVED", "approvedBy": "Verifier"},
            headers=_headers(),
            timeout=10,
        )
        v_body = _assert_envelope(verified, HTTPStatus.OK)
        assert v_body["data"]["status"] == "APPROVED"

        created2 = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "settlementDate": "2026-12-08",
                "shiftName": f"Morning-{str(uuid4())[:4]}",
                "managerId": manager_id,
                "openingCashMinor": 100000,
                "cashCollectedMinor": 500000,
                "upiCollectedMinor": 300000,
                "expensesPaidMinor": 50000,
                "actualHandoverCashMinor": 500000,
                "currency": "INR",
            },
            headers=_headers(),
            timeout=10,
        )
        sid2 = _assert_envelope(created2, HTTPStatus.CREATED)["data"]["id"]
        flagged = requests.patch(
            f"{ENDPOINT}/{sid2}/flag-discrepancy",
            json={"status": "DISCREPANCY_FLAGGED", "discrepancyReason": "Cash shortage 500"},
            headers=_headers(),
            timeout=10,
        )
        f_body = _assert_envelope(flagged, HTTPStatus.OK)
        assert f_body["data"]["status"] == "DISCREPANCY_FLAGGED"

        created3 = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "settlementDate": "2026-12-09",
                "shiftName": f"Night-{str(uuid4())[:4]}",
                "managerId": manager_id,
                "openingCashMinor": 100000,
                "cashCollectedMinor": 500000,
                "upiCollectedMinor": 300000,
                "expensesPaidMinor": 50000,
                "actualHandoverCashMinor": 550000,
                "currency": "INR",
            },
            headers=_headers(),
            timeout=10,
        )
        sid3 = _assert_envelope(created3, HTTPStatus.CREATED)["data"]["id"]
        approved = requests.patch(
            f"{ENDPOINT}/{sid3}/approve",
            json={"status": "APPROVED", "approvedBy": "Super Auditor"},
            headers=_headers(),
            timeout=10,
        )
        a_body = _assert_envelope(approved, HTTPStatus.OK)
        assert a_body["data"]["status"] == "APPROVED"
