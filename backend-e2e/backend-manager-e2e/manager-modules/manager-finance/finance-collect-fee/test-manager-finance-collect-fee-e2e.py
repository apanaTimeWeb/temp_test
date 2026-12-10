# RESPONSIBILITY: Enterprise black-box API E2E suite for manager finance-collect-fee.
from http import HTTPStatus
from uuid import uuid4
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

ENDPOINT = f"{BASE_URL}/api/v1/manager/finance/collect-fee"


class TestManagerFinanceCollectFeeE2E:
    """Enterprise API E2E suite for manager fee collection."""

    def test_invalid_payload_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"memberId": "bad", "amountMinor": 0}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(ENDPOINT, json={"memberId": str(uuid4()), "amountMinor": 50000, "mode": "CASH"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.get(f"{ENDPOINT}/student/{uuid4()}/plan", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_lookup_and_payment_modes(self):
        require_live()
        modes = assert_envelope(requests.get(f"{ENDPOINT}/payment-modes", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert "CASH" in modes["data"] and "UPI" in modes["data"]
        url = f"{ENDPOINT}/lookup?branchId={BRANCH_ID}" if BRANCH_ID else f"{ENDPOINT}/lookup"
        lookup = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(lookup["data"], list)
