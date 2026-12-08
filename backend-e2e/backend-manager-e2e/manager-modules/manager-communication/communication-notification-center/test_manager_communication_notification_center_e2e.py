# RESPONSIBILITY: Enterprise black-box API E2E suite for manager communication-notification-center.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/communication/notifications"


class TestManagerCommunicationNotificationCenterE2E:
    """Enterprise API E2E suite for manager notification center."""

    def test_invalid_tenant_400_and_missing_notification_404(self):
        require_live()
        assert_envelope(requests.get(ENDPOINT, headers=build_headers("bad"), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/read", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_and_clear_all_notifications(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
        cleared = assert_envelope(requests.post(f"{ENDPOINT}/clear-all", headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert cleared["data"]["cleared"] is True
