# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin seats-matrix (Rule 43, Rule 101, Rule 112).
# MODULE: admin-seats-matrix

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/seats_shifts_lockers/seat-matrix"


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


class TestAdminSeatsMatrixE2E:
    """Enterprise API E2E suite for real-time seat matrix."""

    def test_invalid_gym_or_status_returns_400_and_missing_seat_404(self):
        _require_live()
        _assert_envelope(requests.get(ENDPOINT, headers=_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/status", json={"status": "INVALID"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/status", json={"status": "FREE"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_seat_matrix_query_returns_occupancy_cells(self):
        _require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        res = requests.get(url, headers=_headers(), timeout=10)
        body = _assert_envelope(res, HTTPStatus.OK)
        assert isinstance(body["data"], list)
        for cell in body["data"]:
            assert cell["occupancyStatus"] in ("free", "occupied", "expiring", "maintenance")
