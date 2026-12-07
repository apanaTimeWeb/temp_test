# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-password-recovery (Rule 9, Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/auth/forgot-password"
SIGNUP_ENDPOINT = f"{BASE_URL}/auth/signup"


def _require_live():
    if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
        pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")


class TestPublicAuthPasswordRecoveryE2E:
    """Enterprise API E2E suite: strict DTO 400, anti-enumeration parity (email & phone), and no OTP/secret leak."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"identity": ""},
            {"identity": "   "},
            {},
            {"identity": "user@libraryos.in", "channel": "EMAIL"},
        ],
    )
    def test_invalid_or_non_strict_identity_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(ENDPOINT, json=bad_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert res.status_code == HTTPStatus.BAD_REQUEST, res.text
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0

    def test_known_and_unknown_identities_return_identical_non_leaking_response(self):
        _require_live()
        tag = uuid4().hex[:8]
        phone_suffix = str(uuid4().int % 100_000_000).zfill(8)
        signup_payload = {
            "ownerName": f"Recovery Owner {tag}",
            "libraryName": f"Recovery Library {tag}",
            "email": f"recovery.{tag}@libraryos.in",
            "phone": f"+91 98{phone_suffix}",
            "password": "Password123",
        }
        reg = requests.post(SIGNUP_ENDPOINT, json=signup_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert reg.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), reg.text

        unknown_res = requests.post(
            ENDPOINT,
            json={"identity": f"nonexistent.{tag}@libraryos.in"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        known_email_res = requests.post(
            ENDPOINT,
            json={"identity": signup_payload["email"]},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        known_phone_res = requests.post(
            ENDPOINT,
            json={"identity": signup_payload["phone"]},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )

        for res in (unknown_res, known_email_res, known_phone_res):
            assert res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), res.text
            body = res.json()
            assert body["success"] is True
            assert body["message"] == "AUTH.PASSWORD_RECOVERY_ACCEPTED"
            if "requestId" in body and body["requestId"] is not None:
                UUID(str(body["requestId"]))
            assert body["data"]["accepted"] is True
            assert "otp" not in body["data"]
            assert "otpDigest" not in res.text
