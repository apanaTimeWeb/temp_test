# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-password-recovery (Rule 43, Rule 101, Rule 112).
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/api/v1/auth/forgot-password"


class TestPublicAuthPasswordRecoveryE2E:
    """Enterprise API E2E suite: empty identity 400 & non-leaking accepted response."""

    def test_empty_identity_returns_400(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        assert requests.post(ENDPOINT, json={"identity": ""}, timeout=10).status_code == 400

    def test_unknown_identity_returns_generic_accepted(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        res = requests.post(ENDPOINT, json={"identity": "nonexistent@libraryos.in"}, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert res.status_code in (200, 201)
        assert res.json()["data"]["accepted"] is True
