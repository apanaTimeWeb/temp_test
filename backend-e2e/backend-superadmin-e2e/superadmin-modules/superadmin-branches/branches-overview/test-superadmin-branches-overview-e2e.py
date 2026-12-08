# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin branches-overview (Rule 9, Rule 43, Rule 101, Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/branches -> Assert Envelope, RBAC, Validation, Close & Transfer Lifecycle.
# MODULE: superadmin-branches-overview
# RULE: Rule 112 — Complete E2E isolation

from http import HTTPStatus
import os
from uuid import UUID, uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/branches"


def _require_live():
    if not os.getenv("E2E_LIVE_SUPERADMIN"):
        pytest.skip("E2E_LIVE_SUPERADMIN not enabled")


def _auth_headers(token: str = TOKEN, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


def _assert_envelope(res: requests.Response, expected_status: int):
    assert res.status_code == expected_status, res.text
    body = res.json()
    assert body["success"] is (200 <= expected_status < 300)
    assert isinstance(body.get("message"), str) and len(body["message"]) > 0
    if "requestId" in body and body["requestId"] is not None:
        UUID(str(body["requestId"]))
    assert "SELECT " not in res.text
    if expected_status >= 400:
        assert body["data"] is None
        assert isinstance(body.get("errorCode"), str) and len(body["errorCode"]) > 0
    return body


class TestSuperadminBranchesOverviewE2E:
    """Enterprise black-box API E2E suite for branches management."""

    def test_unauthenticated_branches_returns_401(self):
        _require_live()
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        _assert_envelope(res, HTTPStatus.UNAUTHORIZED)

    def test_denied_role_returns_403(self):
        _require_live()
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        res = requests.get(ENDPOINT, headers=_auth_headers(DENIED_TOKEN), timeout=10)
        _assert_envelope(res, HTTPStatus.FORBIDDEN)

    @pytest.mark.parametrize(
        "bad_payload",
        [
            {"name": "", "code": ""},
            {"name": "Branch", "code": "BR-1", "capacity": -5},
            {"name": "Branch", "code": "BR-1", "extraField": "forbidden"},
        ],
    )
    def test_invalid_branch_create_returns_400(self, bad_payload):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.post(
            ENDPOINT,
            json=bad_payload,
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(res, HTTPStatus.BAD_REQUEST)

    def test_branches_create_list_transfer_close_and_rag_lifecycle(self):
        _require_live()
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers=_auth_headers(), timeout=10)
        _assert_envelope(res, HTTPStatus.OK)

        idem_key = str(uuid4())
        tag = idem_key[:6].upper()
        create_payload = {
            "name": f"E2E Branch {tag}",
            "code": f"BR-{tag}",
            "libraryId": str(uuid4()),
            "city": "Prayagraj",
            "address": "12 MG Marg",
            "capacity": 120,
            "shifts": 2,
            "managerName": "Rohan Verma",
            "managerPhone": "+919876543210",
            "managerEmail": f"rohan.{tag.lower()}@libraryos.in",
            "openingDate": "2026-01-15",
            "workingHours": "06:00-22:00",
        }
        created = requests.post(ENDPOINT, json=create_payload, headers=_auth_headers(extra={"Idempotency-Key": idem_key}), timeout=10)
        created_body = _assert_envelope(created, HTTPStatus.CREATED)
        branch_id = created_body["data"]["id"]

        transfer = requests.post(
            f"{ENDPOINT}/transfer-manager",
            json={
                "branchId": branch_id,
                "newManagerName": "Kavita",
                "newManagerEmail": "kavita@libraryos.in",
                "newManagerPhone": "+919876543211",
                "reason": "E2E branch rotation policy",
            },
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(transfer, HTTPStatus.OK)

        closed = requests.post(
            f"{ENDPOINT}/close",
            json={
                "branchId": branch_id,
                "outstandingBooks": 0,
                "memberDuesMinor": 0,
                "closureNotes": "E2E audit check completed cleanly",
            },
            headers=_auth_headers(extra={"Idempotency-Key": str(uuid4())}),
            timeout=10,
        )
        _assert_envelope(closed, HTTPStatus.OK)

        rag = requests.get(f"{ENDPOINT}?page=1&limit=20&format=rag", headers=_auth_headers(), timeout=10)
        _assert_envelope(rag, HTTPStatus.OK)
