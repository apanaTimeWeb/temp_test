# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin communication-complaints (Rule 43, Rule 101, Rule 112).
# MODULE: admin-communication-complaints

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BRANCH_ID = os.getenv("ADMIN_E2E_BRANCH_ID", "")
ENDPOINT = f"{BASE_URL}/api/v1/admin/communication/complaints"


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


class TestAdminCommunicationComplaintsE2E:
    """Enterprise API E2E suite for admin_complaints & anonymous masking."""

    def test_invalid_complaint_400_and_missing_status_404(self):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json={"branchId": "bad"}, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}/status", json={"status": "RESOLVED"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_anonymous_complaint_masks_identity_and_resolves(self):
        _require_live()
        if not BRANCH_ID:
            pytest.skip("ADMIN_E2E_BRANCH_ID not configured")
        created = requests.post(
            ENDPOINT,
            json={
                "branchId": BRANCH_ID,
                "anonymous": True,
                "subject": "WiFi speed drop in Hall B",
                "description": "Bandwidth drops below 2 Mbps.",
                "priority": "HIGH",
                "studentPhone": "+919999988888",
            },
            headers=_headers(),
            timeout=10,
        )
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        cid = c_body["data"]["id"]
        assert c_body["data"]["anonymous"] is True
        assert c_body["data"]["studentPhone"] is None

        _assert_envelope(requests.get(ENDPOINT, headers=_headers(), timeout=10), HTTPStatus.OK)

        resolved = requests.patch(
            f"{ENDPOINT}/{cid}/status",
            json={"status": "RESOLVED", "resolvedBy": "IT Staff", "resolvedNote": "Router rebooted"},
            headers=_headers(),
            timeout=10,
        )
        r_body = _assert_envelope(resolved, HTTPStatus.OK)
        assert r_body["data"]["status"] == "RESOLVED"
