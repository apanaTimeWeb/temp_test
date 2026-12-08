# RESPONSIBILITY: Enterprise black-box API E2E suite for manager members-group-admission.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/members/group-admission"


class TestManagerMembersGroupAdmissionE2E:
    """Enterprise API E2E suite for manager group admission batches."""

    def test_invalid_group_payload_400_and_missing_group_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"groupName": ""}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_group_admissions(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
