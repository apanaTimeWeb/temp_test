# RESPONSIBILITY: Enterprise black-box API E2E suite for manager dashboard-overview.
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

ENDPOINT = f"{BASE_URL}/api/v1/manager/dashboard/overview"


class TestManagerDashboardOverviewE2E:
    """Enterprise API E2E suite for manager dashboard overview."""

    def test_invalid_gym_or_branch_id_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}?branchId=bad", headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_dashboard_overview_returns_expected_contract(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        data = body["data"]
        assert isinstance(data["kpiData"], list) and len(data["kpiData"]) == 4
        assert isinstance(data["seatData"], list)
        assert isinstance(data["actionItems"], list) and len(data["actionItems"]) == 3
        assert isinstance(data["recentAdmissions"], list)
        assert isinstance(data["recentEnquiries"], list)

    def test_missing_x_library_id_hydrates_from_jwt_and_invalid_returns_400(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers(None), timeout=10), HTTPStatus.OK)
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("not-a-uuid"), timeout=10), HTTPStatus.BAD_REQUEST)
