# RESPONSIBILITY: Enterprise black-box API E2E suite for manager members-enquiries.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/members/enquiries"


class TestManagerMembersEnquiriesE2E:
    """Enterprise API E2E suite for manager CRM enquiries and follow-ups."""

    def test_invalid_enquiry_400_and_missing_enquiry_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"name": "A", "phone": "123"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_create_enquiry_add_followup_and_update_status(self):
        require_live()
        if not BRANCH_ID:
            pytest.skip("MANAGER_E2E_BRANCH_ID not configured")

        created = assert_envelope(
            requests.post(
                ENDPOINT,
                json={"branchId": BRANCH_ID, "name": "Rohan Kumar", "phone": "9876543210", "source": "Walk-In"},
                headers=build_headers(),
                timeout=10,
            ),
            HTTPStatus.CREATED,
        )
        enq_id = created["data"]["id"]
        assert created["data"]["status"] == "NEW"

        fu = assert_envelope(
            requests.post(
                f"{ENDPOINT}/{enq_id}/follow-ups",
                json={"date": "2026-12-09", "remark": "Called for evening shift tour"},
                headers=build_headers(),
                timeout=10,
            ),
            HTTPStatus.CREATED,
        )
        assert fu["data"]["status"] == "FOLLOW_UP"
        assert len(fu["data"]["followUps"]) >= 1

        visited = assert_envelope(
            requests.patch(f"{ENDPOINT}/{enq_id}/status", json={"status": "VISITED"}, headers=build_headers(), timeout=10),
            HTTPStatus.OK,
        )
        assert visited["data"]["status"] == "VISITED"
