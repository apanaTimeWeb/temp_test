# RESPONSIBILITY: Enterprise Black-box API E2E suite for public_auth auth-sign-in (Rule 9, Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
LOGIN_ENDPOINT = f"{BASE_URL}/auth/login"
SIGNUP_ENDPOINT = f"{BASE_URL}/auth/signup"


def _require_live():
    if not os.getenv("E2E_LIVE_PUBLIC_AUTH"):
        pytest.skip("E2E_LIVE_PUBLIC_AUTH not enabled")


def _assert_canonical_failure(res: requests.Response, expected_status: HTTPStatus):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is False
    assert body["data"] is None
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "passwordHash" not in res.text
    assert "SELECT " not in res.text
    return body


def _register_test_owner():
    tag = uuid4().hex[:8]
    phone_suffix = str(uuid4().int % 100_000_000).zfill(8)
    payload = {
        "ownerName": f"SignIn Owner {tag}",
        "libraryName": f"SignIn Library {tag}",
        "email": f"signin.{tag}@libraryos.in",
        "phone": f"+91 98{phone_suffix}",
        "password": "Password123",
    }
    res = requests.post(
        SIGNUP_ENDPOINT,
        json=payload,
        headers={"Idempotency-Key": str(uuid4())},
        timeout=10,
    )
    assert res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), res.text
    return payload


class TestPublicAuthSignInE2E:
    """Enterprise API E2E suite: strict DTO 400, 401, 5-strike lockout 429, RBAC 403, session & PII invariants."""

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"email": "", "password": "", "role": "invalid"},
            {"email": "user@libraryos.in", "password": "", "role": "admin"},
            {"email": "   ", "password": "Password123", "role": "superadmin"},
            {"email": "user@libraryos.in", "password": "Password123", "role": "unknown_role"},
            {"email": "user@libraryos.in", "password": "Password123", "role": "admin", "extraField": "forbidden"},
        ],
    )
    def test_invalid_or_non_strict_payload_returns_400(self, bad_payload):
        _require_live()
        res = requests.post(LOGIN_ENDPOINT, json=bad_payload, headers={"Idempotency-Key": str(uuid4())}, timeout=10)
        _assert_canonical_failure(res, HTTPStatus.BAD_REQUEST)

    def test_unknown_user_returns_401_without_leaking_secrets(self):
        _require_live()
        res = requests.post(
            LOGIN_ENDPOINT,
            json={"email": f"nobody.{uuid4().hex[:8]}@unknown.org", "password": "WrongPassword1", "role": "superadmin"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        _assert_canonical_failure(res, HTTPStatus.UNAUTHORIZED)

    def test_existing_user_wrong_password_returns_401_and_locks_after_five_failures(self):
        _require_live()
        owner = _register_test_owner()
        for _ in range(5):
            res = requests.post(
                LOGIN_ENDPOINT,
                json={"email": owner["email"], "password": "WrongPassword999", "role": "admin"},
                headers={"Idempotency-Key": str(uuid4())},
                timeout=10,
            )
            _assert_canonical_failure(res, HTTPStatus.UNAUTHORIZED)

        locked_res = requests.post(
            LOGIN_ENDPOINT,
            json={"email": owner["email"], "password": owner["password"], "role": "admin"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        _assert_canonical_failure(locked_res, HTTPStatus.TOO_MANY_REQUESTS)

    def test_unassigned_role_returns_403_server_rbac_authoritative(self):
        _require_live()
        owner = _register_test_owner()
        res = requests.post(
            LOGIN_ENDPOINT,
            json={"email": owner["email"], "password": owner["password"], "role": "superadmin"},
            headers={"Idempotency-Key": str(uuid4())},
            timeout=10,
        )
        _assert_canonical_failure(res, HTTPStatus.FORBIDDEN)

    def test_valid_sign_in_creates_session_and_returns_canonical_envelope(self):
        _require_live()
        owner = _register_test_owner()
        idem = str(uuid4())
        res = requests.post(
            LOGIN_ENDPOINT,
            json={"email": owner["email"].upper(), "password": owner["password"], "role": "admin"},
            headers={"Idempotency-Key": idem},
            timeout=10,
        )
        assert res.status_code in (HTTPStatus.OK, HTTPStatus.CREATED), res.text
        body = res.json()
        assert body["success"] is True
        assert body["message"] == "AUTH.SIGN_IN_SUCCESS"
        if "requestId" in body and body["requestId"] is not None:
            UUID(str(body["requestId"]))
        data = body["data"]
        UUID(data["sessionId"])
        UUID(data["userId"])
        assert data["email"] == owner["email"].lower()
        assert data["role"] == "admin"
        assert data["idempotencyKey"] == idem
        assert "passwordHash" not in res.text
        assert "sessionTokenHash" not in res.text
