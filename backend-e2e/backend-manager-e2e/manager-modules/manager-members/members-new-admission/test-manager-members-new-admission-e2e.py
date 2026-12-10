# RESPONSIBILITY: Enterprise black-box API E2E suite for manager members-new-admission.
from http import HTTPStatus
from uuid import uuid4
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

ENDPOINT = f"{BASE_URL}/api/v1/manager/members/new-admission"


class TestManagerMembersNewAdmissionE2E:
    """Enterprise API E2E suite for manager new member admission."""

    def test_invalid_payload_or_missing_plan_returns_error(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"fullName": ""}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(
            requests.post(
                ENDPOINT,
                json={
                    "branchId": str(uuid4()),
                    "fullName": "Test Student",
                    "phone": "9876543210",
                    "shiftId": str(uuid4()),
                    "seatId": str(uuid4()),
                    "planId": str(uuid4()),
                    "amountPaidMinor": 100000,
                    "paymentMode": "CASH",
                },
                headers=build_headers(),
                timeout=10,
            ),
            HTTPStatus.NOT_FOUND,
        )

    def test_get_options_requires_valid_branch_and_returns_lists(self):
        require_live()
        assert_envelope(requests.get(f"{ENDPOINT}/options?branchId=bad", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        if not BRANCH_ID:
            pytest.skip("MANAGER_E2E_BRANCH_ID not configured")
        body = assert_envelope(requests.get(f"{ENDPOINT}/options?branchId={BRANCH_ID}", headers=build_headers(), timeout=10), HTTPStatus.OK)
        for key in ("plans", "shifts", "availableSeats", "availableLockers"):
            assert isinstance(body["data"][key], list)
