# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-account-registration (Rule 43, Rule 101, Rule 112).
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/api/v1/auth/signup"


class TestPublicAuthAccountRegistrationE2E:
    """Enterprise API E2E suite: +91 phone/password validation 400, idempotency replay & duplicate 409."""

    def test_invalid_phone_or_weak_password_returns_400(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        res = requests.post(
            ENDPOINT,
            json={"ownerName": "A", "libraryName": "B", "email": "bad", "phone": "12345", "password": "weak"},
            timeout=10,
        )
        assert res.status_code == 400

    def test_signup_idempotency_and_duplicate_409(self):
        if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
            pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")
        idem = str(uuid4())
        payload = {
            "ownerName": "E2E Owner",
            "libraryName": f"E2E Library {idem[:6]}",
            "email": f"e2e.{idem[:6]}@libraryos.in",
            "phone": f"+91 98{str(uuid4().int)[:8]}",
            "password": "Password123",
        }
        r1 = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": idem}, timeout=10)
        r2 = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": idem}, timeout=10)
        assert r1.status_code in (200, 201)
        assert r1.json()["data"]["registrationId"] == r2.json()["data"]["registrationId"]

        dup = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert dup.status_code == 409
