# RESPONSIBILITY: Enterprise black-box API E2E suite for manager members-id-card-generator.
from http import HTTPStatus
from uuid import uuid4
import requests
from _helpers import BASE_URL, BRANCH_ID, assert_envelope, build_headers, require_live

ENDPOINT = f"{BASE_URL}/api/v1/manager/members/id-cards"


class TestManagerMembersIdCardGeneratorE2E:
    """Enterprise API E2E suite for member ID card generation and print tracking."""

    def test_invalid_request_400_and_missing_member_404(self):
        require_live()
        assert_envelope(requests.post(ENDPOINT, json={"memberId": "bad"}, headers=build_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        assert_envelope(requests.post(ENDPOINT, json={"memberId": str(uuid4())}, headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/print", headers=build_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_list_id_cards(self):
        require_live()
        url = f"{ENDPOINT}?branchId={BRANCH_ID}" if BRANCH_ID else ENDPOINT
        body = assert_envelope(requests.get(url, headers=build_headers(), timeout=10), HTTPStatus.OK)
        assert isinstance(body["data"], list)
