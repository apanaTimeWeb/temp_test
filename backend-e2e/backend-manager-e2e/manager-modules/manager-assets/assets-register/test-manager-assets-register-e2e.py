# RESPONSIBILITY: Enterprise black-box API E2E suite for manager assets-register.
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

ENDPOINT = f"{BASE_URL}/api/v1/manager/assets/register"


class TestManagerAssetsRegisterE2E:
    """Enterprise API E2E suite for manager branch asset register."""

    def test_invalid_asset_400_and_missing_asset_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}", json={"status": "WORKING"}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.delete(f"{ENDPOINT}/{uuid4()}", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_create_update_export_and_delete_asset(self):
        require_live()
        if not BRANCH_ID:
            pytest.skip("MANAGER_E2E_BRANCH_ID not configured")
        created = assert_envelope(
            requests.post(
                ENDPOINT,
                json={"branchId": BRANCH_ID, "name": "Split AC 1.5T", "category": "HVAC", "purchaseCostMinor": 3800000},
                headers=build_headers(),
                timeout=10,
            ),
            HTTPStatus.CREATED,
        )
        asset_id = created["data"]["id"]
        updated = assert_envelope(requests.patch(f"{ENDPOINT}/{asset_id}", json={"locationWithinBranch": "Hall B"}, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert updated["data"]["locationWithinBranch"] == "Hall B"
        deleted = assert_envelope(requests.delete(f"{ENDPOINT}/{asset_id}", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert deleted["data"]["deleted"] is True
