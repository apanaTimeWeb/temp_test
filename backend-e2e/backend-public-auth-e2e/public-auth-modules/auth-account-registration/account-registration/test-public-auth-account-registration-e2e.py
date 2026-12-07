# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-account-registration (Rule 9, Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
ENDPOINT = f"{BASE_URL}/auth/signup"
LOGIN_ENDPOINT = f"{BASE_URL}/auth/login"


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
    assert "passwordHash" not in res.text
    return body


def _new_signup_payload():
    tag = uuid4().hex[:8]
    phone_suffix = str(uuid4().int % 100_000_000).zfill(8)
    return {
        "ownerName": f"E2E Owner {tag}",
        "libraryName": f"E2E Library {tag}",
        "email": f"e2e.{tag}@libraryos.in",
        "phone": f"+91 98{phone_suffix}",
        "password": "Password123",
    }


class TestPublicAuthAccountRegistrationE2E:
    """Enterprise API E2E suite: +91 phone/password/strict validation 400, idempotency replay, duplicate 409, and signup->login persistence."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"ownerName": "A", "libraryName": "Lib", "email": "a@b.in", "phone": "+91 9876543210", "password": "Password123"},
            {"ownerName": "Owner", "libraryName": "L", "email": "a@b.in", "phone": "+91 9876543210", "password": "Password123"},
            {"ownerName": "Owner", "libraryName": "Library", "email": "not-an-email", "phone": "+91 9876543210", "password": "Password123"},
            {"ownerName": "Owner", "libraryName": "Library", "email": "a@b.in", "phone": "9876543210", "password": "Password123"},
            {"ownerName": "Owner", "libraryName": "Library", "email": "a@b.in", "phone": "+91 9876543210", "password": "weak"},
            {"ownerName": "Owner", "libraryName": "Library", "email": "a@b.in", "phone": "+91 9876543210", "password": "password123"},
            {"ownerName": "Owner", "libraryName": "Library", "email": "a@b.in", "phone": "+91 9876543210", "password": "PasswordOne"},
            {
                "ownerName": "Owner",
                "libraryName": "Library",
                "email": "a@b.in",
                "phone": "+91 9876543210",
                "password": "Password123",
                "confirmPassword": "Password123",
            },
        ],
    )
    def test_invalid_or_non_strict_payload_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(ENDPOINT, json=bad_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        _assert_canonical_failure(res, HTTPStatus.BAD_REQUEST)

    def test_signup_idempotency_replay_and_duplicate_email_phone_409(self):
        _require_live()
        idem = str(uuid4())
        payload = _new_signup_payload()

        r1 = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": idem}, timeout=10)
        r2 = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": idem}, timeout=10)
        assert r1.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), r1.text
        assert r2.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), r2.text

        b1, b2 = r1.json(), r2.json()
        assert b1["success"] is True and b2["success"] is True
        assert b2["message"] == "AUTH.REGISTRATION_REPLAYED"
        assert b1["data"]["registrationId"] == b2["data"]["registrationId"]
        assert b1["data"]["userId"] == b2["data"]["userId"]
        assert b1["data"]["status"] == "PENDING_WIZARD"
        UUID(b1["data"]["registrationId"])
        UUID(b1["data"]["userId"])
        if "requestId" in b1 and b1["requestId"] is not None:
            UUID(str(b1["requestId"]))
        assert "passwordHash" not in r1.text
        assert payload["password"] not in r1.text

        dup_email = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        _assert_canonical_failure(dup_email, HTTPStatus.CONFLICT)

        dup_phone_payload = {
            **payload,
            "email": f"other.{uuid4().hex[:8]}@libraryos.in",
            "phone": payload["phone"].replace(" ", ""),
        }
        dup_phone = requests.post(ENDPOINT, json=dup_phone_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        _assert_canonical_failure(dup_phone, HTTPStatus.CONFLICT)

    def test_signup_persists_user_for_immediate_sign_in(self):
        _require_live()
        payload = _new_signup_payload()
        reg = requests.post(ENDPOINT, json=payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        assert reg.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), reg.text

        login_res = requests.post(
            LOGIN_ENDPOINT,
            json={"email": payload["email"], "password": payload["password"], "role": "admin"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        assert login_res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), login_res.text
        login_body = login_res.json()
        assert login_body["success"] is True
        assert login_body["data"]["email"] == payload["email"].lower()
        assert login_body["data"]["role"] == "admin"
