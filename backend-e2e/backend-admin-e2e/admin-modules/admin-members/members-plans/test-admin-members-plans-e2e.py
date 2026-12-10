# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin members-plans (Rule 43, Rule 101, Rule 112).
# MODULE: admin-members-plans

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
ENDPOINT = f"{BASE_URL}/api/v1/admin/members/plans"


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


class TestAdminMembersPlansE2E:
    """Enterprise API E2E suite for admin_membership_plans."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"name": "   ", "priceMinor": 1000, "durationLabel": "1 Month", "durationDays": 30},
            {"name": "Plan", "priceMinor": -10, "durationLabel": "1 Month", "durationDays": 30},
            {"name": "Plan", "priceMinor": 1000, "durationLabel": "1 Month", "durationDays": 0},
        ],
    )
    def test_invalid_plan_returns_400(self, bad_payload):
        _require_live()
        _assert_envelope(requests.post(ENDPOINT, json=bad_payload, headers=_headers(), timeout=10), HTTPStatus.BAD_REQUEST)

    def test_missing_plan_returns_404(self):
        _require_live()
        _assert_envelope(requests.patch(f"{ENDPOINT}/{uuid4()}", json={"status": "INACTIVE"}, headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)
        _assert_envelope(requests.delete(f"{ENDPOINT}/{uuid4()}", headers=_headers(), timeout=10), HTTPStatus.NOT_FOUND)

    def test_plan_create_duplicate_409_update_and_delete(self):
        _require_live()
        tag = str(uuid4())[:6]
        payload = {
            "name": f"E2E Gold Plan {tag}",
            "priceMinor": 250000,
            "currency": "INR",
            "durationLabel": "1 Month",
            "durationDays": 30,
            "features": ["WiFi", "RO Water"],
        }
        created = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        c_body = _assert_envelope(created, HTTPStatus.CREATED)
        plan_id = c_body["data"]["id"]
        assert c_body["data"]["priceMinor"] == "250000"

        _assert_envelope(requests.get(ENDPOINT, headers=_headers(), timeout=10), HTTPStatus.OK)

        dup = requests.post(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        _assert_envelope(dup, HTTPStatus.CONFLICT)

        updated = requests.patch(f"{ENDPOINT}/{plan_id}", json={"priceMinor": 280000}, headers=_headers(), timeout=10)
        u_body = _assert_envelope(updated, HTTPStatus.OK)
        assert u_body["data"]["priceMinor"] == "280000"

        deleted = requests.delete(f"{ENDPOINT}/{plan_id}", headers=_headers(), timeout=10)
        _assert_envelope(deleted, HTTPStatus.OK)
