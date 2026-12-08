# RESPONSIBILITY: Enterprise black-box API E2E suite for manager settings-help-support.
from http import HTTPStatus
from uuid import uuid4
import pytest
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/settings/help-support"


class TestManagerSettingsHelpSupportE2E:
    """Enterprise API E2E suite for manager help & support tickets, announcements, and system status."""

    def test_invalid_ticket_400_and_missing_ticket_404(self):
        require_live()
        assert_envelope(requests.post(f"{ENDPOINT}/tickets", json={"branchId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}/tickets/{uuid4()}", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_system_status_announcements_and_ticket_flow(self):
        require_live()
        status = assert_envelope(requests.get(f"{ENDPOINT}/system-status", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(status["data"]["services"], list)
        ann = assert_envelope(requests.get(f"{ENDPOINT}/announcements", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(ann["data"], list)
        if BRANCH_ID:
            created = assert_envelope(
                requests.post(
                    f"{ENDPOINT}/tickets",
                    json={"branchId": BRANCH_ID, "category": "Technical", "subject": "QR scanner lag", "description": "Slow response"},
                    headers=build_headers(),
                    timeout=10,
                ),
                HTTPStatus.CREATED,
            )
            tkt_id = created["data"]["id"]
            detail = assert_envelope(requests.get(f"{ENDPOINT}/tickets/{tkt_id}", headers=build_headers(), timeout=10), HTTPStatus.OK)
            assert detail["data"]["id"] == tkt_id
