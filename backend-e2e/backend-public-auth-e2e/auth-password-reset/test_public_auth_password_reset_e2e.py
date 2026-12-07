# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-password-reset (Rule 43, Rule 101, Rule 112).
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/api/v1/auth/reset-password"


class TestPublicAuthPasswordResetE2E:
    """Enterprise API E2E suite: 6-digit OTP format 400 & invalid/expired OTP 401."""

    def test_malformed_otp_returns_400(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        assert requests.post(ENDPOINT, json={"otp": "12a", "newPassword": "weak"}, timeout=10).status_code == 400

    def test_invalid_otp_returns_401(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        res = requests.post(ENDPOINT, json={"otp": "999999", "newPassword": "NewPassword1"}, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False
