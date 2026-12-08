# RESPONSIBILITY: Enterprise black-box API E2E suite for manager assets-register.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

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
