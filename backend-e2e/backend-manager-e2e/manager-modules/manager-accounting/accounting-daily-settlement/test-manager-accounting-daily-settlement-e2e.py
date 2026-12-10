# RESPONSIBILITY: Enterprise black-box API E2E suite for manager accounting-daily-settlement.
from http import HTTPStatus
import pytest
import requests
from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("MANAGER_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("MANAGER_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("MANAGER_E2E_BRANCH_ID", "")


def require_live() -> None:
    if not os.getenv("E2E_LIVE_MANAGER"):
        pytest.skip("E2E_LIVE_MANAGER not enabled")


def build_headers(library_id: str | None = LIBRARY_ID) -> dict[str, str]:
    headers = {"Content-Type": "application/json", "Idempotency-Key": str(uuid4())}
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"
    if library_id is not None:
        headers["x-library-id"] = library_id
    return headers


def assert_envelope(res: requests.Response, expected_status: int) -> dict:
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (HTTPStatus.OK <= expected_status < HTTPStatus.MULTIPLE_CHOICES)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if body.get("requestId") is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= HTTPStatus.BAD_REQUEST:
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body

ENDPOINT = f"{BASE_URL}/api/v1/manager/accounts/daily-settlements"


class TestManagerAccountingDailySettlementE2E:
    """Enterprise API E2E suite for manager daily cash settlements."""

    def test_invalid_payload_or_tenant_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(f"{ENDPOINT}/Morning/settle", json={"branchId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_list_settlements_kpis_and_settle_shift(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        kpis = assert_envelope(requests.get(f"{ENDPOINT}/kpis", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "totalCashCollectedMinor" in kpis["data"]
        if BRANCH_ID:
            settled = assert_envelope(
                requests.post(
                    f"{ENDPOINT}/Morning/settle",
                    json={"branchId": BRANCH_ID, "actualHandoverCashMinor": 0, "managerNotes": "E2E settlement"},
                    headers=build_headers(),
                    timeout=10,
                ),
                HTTPStatus.OK,
            )
            assert settled["data"]["shiftName"] == "Morning"
