# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin finance-auto-suspend (Rule 43, Rule 101, Rule 112).
# MODULE: admin-finance-auto-suspend

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/finance/auto-suspend"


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


class TestAdminFinanceAutoSuspendE2E:
    """Enterprise API E2E suite for admin_auto_suspend_rules."""

    def test_invalid_rules_payload_returns_400(self):
        _require_live()
        _assert_envelope(requests.put(f"{ENDPOINT}/rules", json={"branchId": "bad"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.post(f"{ENDPOINT}/execute/not-a-uuid", headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_auto_suspend_rules_upsert_read_and_execute(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        payload = {
            "branchId": BRANCH_ID,
            "absenteeThresholdDays": 10,
            "feeOverdueThresholdDays": 7,
            "autoReleaseSeat": True,
            "sendWhatsappWarning": True,
        }
        up = requests.put(f"{ENDPOINT}/rules", json=payload, headers=_headers(), timeout=10)
        up_body = _assert_envelope(up, HTTPStatus.OK)
        assert up_body["data"]["absenteeThresholdDays"] == 10

        listed = requests.get(f"{ENDPOINT}/rules", headers=_headers(), timeout=10)
        l_body = _assert_envelope(listed, HTTPStatus.OK)
        assert isinstance(l_body["data"], list)

        exe = requests.post(f"{ENDPOINT}/execute/{BRANCH_ID}", headers=_headers(), timeout=10)
        e_body = _assert_envelope(exe, HTTPStatus.OK)
        assert "suspendedCount" in e_body["data"]
