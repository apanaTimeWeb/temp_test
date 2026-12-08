# RESPONSIBILITY: Enterprise black-box API E2E suite for manager members-new-admission.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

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
