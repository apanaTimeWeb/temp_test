# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin settings-support (Rule 43, Rule 101, Rule 112).
# MODULE: admin-settings-support

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/support"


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


class TestAdminSettingsSupportE2E:
    """Enterprise API E2E suite for admin_support_tickets."""

    def test_invalid_ticket_id_and_missing_id_return_400_and_404(self):
        _require_live()
        _assert_envelope(requests.get(f"{ENDPOINT}/not-a-uuid", headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.get(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"subject": "   ", "description": "Valid"},
            {"subject": "Valid", "description": "   "},
            {"subject": "Bug", "description": "Details", "priority": "INVALID"},
        ],
    )
    def test_invalid_ticket_create_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(ENDPOINT, json=bad_payload, headers=_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_support_ticket_create_detail_list_and_tenant_isolation(self):
        _require_live()
        tag = str(uuid4())[:6]
        payload = {
            "category": "BILLING",
            "priority": "HIGH",
            "subject": f"E2E Invoice Sync {tag}",
            "description": "Reconciliation check on branch invoice.",
        }
        if BRANCH_ID:
            payload["branchId"] = BRANCH_ID
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        ticket_id = c_body["data"]["id"]
        assert c_body["data"]["subject"] == payload["subject"]

        detail = requests.get(f"{ENDPOINT}/{ticket_id}", headers=_headers(), timeout=10)
        d_body = _assert_envelope(detail, HTTPStatus.OK)
        assert d_body["data"]["id"] == ticket_id

        listed = requests.get(ENDPOINT, headers=_headers(), timeout=10)
        l_body = _assert_envelope(listed, HTTPStatus.OK)
        assert any(t["id"] == ticket_id for t in l_body["data"])

        isolated = requests.get(f"{ENDPOINT}/{ticket_id}", headers=_headers(str(uuid4())), timeout=10)
        _assert_envelope(isolated, HTTPStatus.FORBIDDEN)
