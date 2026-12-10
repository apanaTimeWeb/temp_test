# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin settings-profile (Rule 43, Rule 101, Rule 112).
# MODULE: admin-settings-profile

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
ENDPOINT = f"{BASE_URL}/api/v1/admin/settings/profile"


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
    assert "INSERT INTO" not in res.text
    if expected_status >= 400:
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestAdminSettingsProfileE2E:
    """Enterprise API E2E suite for admin_profile_settings."""

    @pytest.mark.parametrize("bad_library_id", ["", "not-a-uuid", "12345"])
    def test_invalid_library_id_returns_400(self, bad_library_id):
        _require_live()
        res = requests.get(ENDPOINT, headers=_headers(bad_library_id), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"contactEmail": "not-an-email"},
            {"currencyCode": "invalid"},
            {"unknownField": "forbidden"},
        ],
    )
    def test_invalid_profile_patch_returns_400(self, bad_payload):
        _require_live()
        res = requests.patch(ENDPOINT, json=bad_payload, headers=_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_profile_upsert_and_read_persistence_and_tenant_isolation(self):
        _require_live()
        tag = str(uuid4())[:6]
        payload = {
            "libraryName": f"Takshila E2E {tag}",
            "contactEmail": f"owner+{tag}@takshila.org",
            "contactPhone": "+919876543210",
            "businessTimezone": "Asia/Kolkata",
            "currencyCode": "INR",
            "bio": "Enterprise E2E library profile",
        }
        updated = requests.patch(ENDPOINT, json=payload, headers=_headers(), timeout=10)
        up_body = _assert_envelope(updated, HTTPStatus.OK)
        assert up_body["data"]["libraryName"] == payload["libraryName"]
        assert up_body["data"]["contactEmail"] == payload["contactEmail"]
        assert up_body["data"]["currencyCode"] == "INR"

        fetched = requests.get(ENDPOINT, headers=_headers(), timeout=10)
        get_body = _assert_envelope(fetched, HTTPStatus.OK)
        assert get_body["data"]["libraryName"] == payload["libraryName"]
        assert get_body["data"]["libraryId"] == LIBRARY_ID.lower()

        other_gym = str(uuid4())
        isolated = requests.get(ENDPOINT, headers=_headers(other_gym), timeout=10)
        if isolated.status_code == HTTPStatus.OK:
            iso_data = isolated.json().get("data")
            if iso_data:
                assert iso_data["libraryName"] != payload["libraryName"]
