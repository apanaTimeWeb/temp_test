# RESPONSIBILITY: Black-box API E2E tests for superadmin users-directory (Rule 43 & Rule 112).
import os
import uuid
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/users/directory"


class TestSuperadminUsersDirectoryE2E:
    """Self-contained API E2E suite for users-directory."""

    def test_unauthenticated_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_list_create_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
        res = requests.get(ENDPOINT, headers=headers, timeout=10)
        assert res.status_code == 200
        assert "summary" in res.json()

        rag = requests.get(f"{ENDPOINT}?format=rag", headers=headers, timeout=10)
        assert rag.status_code == 200
        assert rag.json()["format"] == "rag"

        suffix = str(uuid.uuid4())[:6]
        created = requests.post(
            ENDPOINT,
            json={
                "name": f"E2E User {suffix}",
                "username": f"e2e.user.{suffix}",
                "email": f"e2e.{suffix}@libraryos.in",
                "role": "Admin",
                "branch": "HQ Platform",
                "twoFactor": True,
            },
            headers=headers,
            timeout=10,
        )
        assert created.status_code in (200, 201)
        assert created.json()["success"] is True
