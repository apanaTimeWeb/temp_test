# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-password-reset (Rule 9, Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/auth/reset-password"


def _require_live():
    if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
        pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")


def _assert_canonical_failure(res: requests.Response, expected_status: HTTPStatus):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is False
    assert body["data"] is None
    assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "otpDigest" not in res.text
    assert "passwordHash" not in res.text
    assert "SELECT " not in res.text
    return body


class TestPublicAuthPasswordResetE2E:
    """Enterprise API E2E suite: 6-digit OTP & password policy 400, strict DTO check, invalid/expired OTP 401, no secret leak."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"otp": "12a", "newPassword": "NewPassword1"},
            {"otp": "12345", "newPassword": "NewPassword1"},
            {"otp": "1234567", "newPassword": "NewPassword1"},
            {"otp": "123456", "newPassword": "weak"},
            {"otp": "123456", "newPassword": "password123"},
            {"otp": "123456", "newPassword": "PasswordOnly"},
            {"otp": "123456", "newPassword": "NewPassword1", "confirmPassword": "NewPassword1"},
        ],
    )
    def test_malformed_otp_or_weak_password_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(ENDPOINT, json=bad_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        _assert_canonical_failure(res, HTTPStatus.BAD_REQUEST)

    def test_invalid_or_expired_otp_returns_401_without_leaking_secrets(self):
        _require_live()
        res = requests.post(
            ENDPOINT,
            json={"otp": "999999", "newPassword": "NewPassword1"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        _assert_canonical_failure(res, HTTPStatus.UNAUTHORIZED)

    def test_seeded_otp_resets_password_revokes_sessions_and_blocks_reuse(self):
        _require_live()
        seeded_otp = os.getenv("E2E_SEEDED_RESET_OTP")
        if not seeded_otp:
            pytest.skip("E2E_SEEDED_RESET_OTP not provided for destructive live OTP consumption")
        res = requests.post(
            ENDPOINT,
            json={"otp": seeded_otp, "newPassword": "ResetPassword123"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        assert res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), res.text
        body = res.json()
        assert body["success"] is True
        if "requestId" in body and body["requestId"] is not None:
            UUID(str(body["requestId"]))
        assert body["data"]["sessionsRevoked"] is True

        replay = requests.post(
            ENDPOINT,
            json={"otp": seeded_otp, "newPassword": "ResetPassword456"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        _assert_canonical_failure(replay, HTTPStatus.UNAUTHORIZED)
