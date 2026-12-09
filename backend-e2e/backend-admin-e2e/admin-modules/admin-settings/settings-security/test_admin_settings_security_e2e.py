# RESPONSIBILITY: Enterprise Black-box API E2E suite for admin settings-security (Rule 43, Rule 101, Rule 112).
# MODULE: admin-settings-security

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("ADMIN_E2E_TOKEN", "")
LIBRARY_ID = os.getenv("ADMIN_E2E_LIBRARY_ID", str(uuid4()))
BASE_PATH = f"{BASE_URL}/api/v1/admin/settings/security"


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


class TestAdminSettingsSecurityE2E:
    """Enterprise API E2E suite for admin_security_policies & fraud alerts."""

    def test_missing_library_id_returns_400(self):
        _require_live()
        res = requests.get(f"{BASE_PATH}/policy", headers=_headers("bad"), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"sessionTimeoutMinutes": 2},
            {"sessionTimeoutMinutes": 9999},
            {"maxFailedAttempts": 0},
            {"unknown": True},
        ],
    )
    def test_invalid_security_policy_returns_400(self, bad_payload):
        _require_live()
        res = requests.put(f"{BASE_PATH}/policy", json=bad_payload, headers=_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_security_policy_upsert_and_fraud_alerts_read(self):
        _require_live()
        payload = {
            "mfaRequired": True,
            "sessionTimeoutMinutes": 90,
            "maxFailedAttempts": 4,
            "ipAllowlist": ["10.0.0.1/24"],
        }
        up = requests.put(f"{BASE_PATH}/policy", json=payload, headers=_headers(), timeout=10)
        up_body = _assert_envelope(up, HTTPStatus.OK)
        assert up_body["data"]["mfaRequired"] is True
        assert up_body["data"]["sessionTimeoutMinutes"] == 90
        assert up_body["data"]["ipAllowlist"] == ["10.0.0.1/24"]

        fetched = requests.get(f"{BASE_PATH}/policy", headers=_headers(), timeout=10)
        get_body = _assert_envelope(fetched, HTTPStatus.OK)
        assert get_body["data"]["sessionTimeoutMinutes"] == 90

        alerts = requests.get(f"{BASE_PATH}/fraud-alerts", headers=_headers(), timeout=10)
        alerts_body = _assert_envelope(alerts, HTTPStatus.OK)
        assert isinstance(alerts_body["data"], list)
