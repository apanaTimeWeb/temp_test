# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin accounting-financial-reports (Rule 43, Rule 101, Rule 112).
# MODULE: admin-accounting-financial-reports

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
ENDPOINT = f"{BASE_URL}/api/v1/admin/accounting/reports/financial"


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


class TestAdminAccountingFinancialReportsE2E:
    """Enterprise API E2E suite for P&L financial report aggregation."""

    def test_invalid_date_range_or_library_returns_400(self):
        _require_live()
        _assert_envelope(requests.get(ENDPOINT, headers=_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.get(f"{ENDPOINT}?startDate=2026-12-31&endDate=2026-01-01", headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_financial_report_returns_pnl_minor_unit_strings(self):
        _require_live()
        res = requests.get(f"{ENDPOINT}?startDate=2026-01-01&endDate=2026-12-31", headers=_headers(), timeout=10)
        body = _assert_envelope(res, HTTPStatus.OK)
        data = body["data"]
        assert isinstance(data["totalIncomeMinor"], str)
        assert isinstance(data["totalExpenseMinor"], str)
        assert isinstance(data["netProfitMinor"], str)
        assert isinstance(data["monthly"], list)
        assert isinstance(data["expenseByCategory"], list)
