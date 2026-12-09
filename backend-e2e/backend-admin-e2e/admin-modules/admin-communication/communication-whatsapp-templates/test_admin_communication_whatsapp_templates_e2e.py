# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin communication-whatsapp-templates (Rule 43, Rule 101, Rule 112).
# MODULE: admin-communication-whatsapp-templates

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
ENDPOINT = f"{BASE_URL}/api/v1/admin/communication/whatsapp/templates"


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


class TestAdminCommunicationWhatsappTemplatesE2E:
    """Enterprise API E2E suite for admin_whatsapp_templates."""

    def test_invalid_template_400_and_missing_patch_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"templateKey": "  ", "title": "T", "body": "B"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}", json={"title": "Updated"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_template_create_duplicate_409_update_and_delete(self):
        _require_live()
        tag = str(uuid4())[:6]
        payload = {
            "templateKey": f"e2e_tpl_{tag}",
            "title": "E2E Welcome",
            "category": "Onboarding",
            "body": "Welcome {{name}}!",
            "dispatchMode": "AUTO_API_SINGLE",
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        tid = c_body["data"]["id"]

        _assert_envelope(requests.get(ENDPOINT, headers=_headers(), timeout=10), HTTPStatus.OK)

        dup = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        _assert_envelope(dup, HTTPStatus.CONFLICT)

        updated = requests.patch(f"{ENDPOINT}/{tid}", json={"dispatchMode": "MANUAL_FREE_WEB"}, headers=_headers(), timeout=10)
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["dispatchMode"] == "MANUAL_FREE_WEB"

        deleted = requests.delete(f"{ENDPOINT}/{tid}", headers=_headers(), timeout=10)
        _assert_envelope(deleted, HTTPStatus.OK)
