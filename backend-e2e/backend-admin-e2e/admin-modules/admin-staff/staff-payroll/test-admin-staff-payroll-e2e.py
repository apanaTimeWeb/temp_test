# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin staff-payroll (Rule 43, Rule 101, Rule 112).
# MODULE: admin-staff-payroll

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
STAFF_ID = os.getenv("ADMIN_E2E_STAFF_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/staff_payroll"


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


class TestAdminStaffPayrollE2E:
    """Enterprise API E2E suite for admin_staff_payrolls."""

    def test_negative_net_payroll_returns_400_and_missing_slip_404(self):
        _require_live()
        _assert_envelope(
            requests.post(
                ENDPOINT,
                json={
                    "branchId": str(uuid4()),
                    "staffId": str(uuid4()),
                    "payrollMonth": "2026-12",
                    "grossAmountMinor": "1000",
                    "deductionsMinor": "5000",
                },
                headers=_headers(),
                timeout=10,
            ),
            HTTPStatus.BAD_REQUEST,
        )
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}/slip", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_payroll_create_duplicate_409_slip_and_disburse(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID required")
        tag = str(uuid4())[:6]
        s_res = requests.post(
            f"{BASE_URL}/api/v1/admin/staff_users",
            json={
                "branchId": BRANCH_ID,
                "name": f"E2E PayStaff {tag}",
                "username": f"pay_{tag}",
                "email": f"pay+{tag}@library.in",
                "phone": "+919876543211",
                "roleLabel": "Staff",
                "baseSalaryMinor": "2500000",
            },
            headers=_headers(),
            timeout=10,
        )
        staff_id = _assert_envelope(s_res, HTTPStatus.CREATED)["data"]["id"]
        payload = {
            "branchId": BRANCH_ID,
            "staffId": staff_id,
            "payrollMonth": "2026-11",
            "grossAmountMinor": "2500000",
            "allowancesMinor": "200000",
            "deductionsMinor": "100000",
            "advanceSalaryDeductionMinor": "0",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        pid = c_body["data"]["id"]
        assert c_body["data"]["netAmountMinor"] == "2600000"

        _assert_envelope(requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10), HTTPStatus.CONFLICT)

        slip = requests.get(f"{ENDPOINT}/{pid}/slip", headers=_headers(), timeout=10)
        s_body = _assert_envelope(slip, HTTPStatus.OK)
        assert s_body["data"]["id"] == pid

        disb = requests.post(
            f"{ENDPOINT}/disburse",
            json={"payrollId": pid, "paymentMethod": "UPI", "transactionRef": f"UTR-{str(uuid4())[:8]}"},
            headers=_headers(),
            timeout=10,
        )
        d_body = _assert_envelope(disb, HTTPStatus.OK)
        assert d_body["data"]["status"] == "DISBURSED"

        re_disb = requests.post(
            f"{ENDPOINT}/disburse",
            json={"payrollId": pid, "paymentMethod": "UPI"},
            headers=_headers(),
            timeout=10,
        )
        _assert_envelope(re_disb, HTTPStatus.CONFLICT)
