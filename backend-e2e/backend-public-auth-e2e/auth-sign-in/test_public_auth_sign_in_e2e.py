# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-sign-in (Rule 43, Rule 101, Rule 112).
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/api/v1/auth/login"


class TestPublicAuthSignInE2E:
    """Enterprise API E2E suite: validation 400, invalid credentials 401 & role-context check."""

    def test_invalid_payload_returns_400(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        res = requests.post(ENDPOINT, json={"email": "", "password": "", "role": "invalid"}, timeout=10)
        assert res.status_code == 400

    def test_wrong_credentials_return_401(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        res = requests.post(
            ENDPOINT,
            json={"email": "nobody@unknown.org", "password": "WrongPassword1", "role": "superadmin"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        assert res.status_code == 401
        assert res.json()["success"] is False
