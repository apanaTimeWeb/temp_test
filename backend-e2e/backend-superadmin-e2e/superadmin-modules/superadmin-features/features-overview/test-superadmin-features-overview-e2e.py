# RESPONSIBILITY: Enterprise Black-box API E2E suite for superadmin features-overview (Rule 43, Rule 101, Rule 112).
from http import HTTPStatus
import os
from uuid import uuid4
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://127.0.0.1:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
DENIED_TOKEN = os.getenv("SUPERADMIN_E2E_DENIED_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/features/overview"


def auth_headers(tok: str, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    if extra:
        headers.update(extra)
    return headers


class TestSuperadminFeaturesOverviewE2E:
    """Enterprise API E2E suite: 401, 403 RBAC, 400/404 toggle & simulator, RAG."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10, allow_redirects=False)
        assert res.status_code == HTTPStatus.UNAUTHORIZED
        assert res.json()["success"] is False

    def test_denied_role_returns_403(self):
        if not DENIED_TOKEN:
            pytest.skip("SUPERADMIN_E2E_DENIED_TOKEN not configured")
        assert requests.get(ENDPOINT, headers=auth_headers(DENIED_TOKEN), timeout=10).status_code == HTTPStatus.FORBIDDEN

    def test_invalid_toggle_returns_400_and_unknown_module_returns_404(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        assert requests.post(f"{ENDPOINT}/toggle", json={"moduleId": ""}, headers=auth_headers(TOKEN), timeout=10).status_code == HTTPStatus.BAD_REQUEST
        assert (
            requests.post(
                f"{ENDPOINT}/toggle",
                json={"moduleId": "nonexistent-module", "level": "platform_default", "enabled": True},
                headers=auth_headers(TOKEN, {"Idempotency-Key": str(uuid4())}),
                timeout=10,
            ).status_code
            == HTTPStatus.NOT_FOUND
        )

    def test_list_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured")
        rag = requests.get(f"{ENDPOINT}?format=rag", headers=auth_headers(TOKEN), timeout=10)
        assert rag.status_code == HTTPStatus.OK
        assert rag.json()["format"] == "rag"

        lst = requests.get(ENDPOINT, headers=auth_headers(TOKEN), timeout=10)
        assert lst.status_code == HTTPStatus.OK
        items = lst.json().get("items") or lst.json().get("data") or []
        if items:
            mod_id = items[0]["moduleId"]
            ent_res = requests.put(
                f"{ENDPOINT}/plan-entitlements",
                json={
                    "moduleId": mod_id,
                    "starterPlanAllowed": True,
                    "professionalPlanAllowed": True,
                    "enterprisePlanAllowed": True,
                },
                headers=auth_headers(TOKEN),
                timeout=10,
            )
            assert ent_res.status_code == HTTPStatus.OK
