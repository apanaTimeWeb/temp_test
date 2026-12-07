# RESPONSIBILITY: Black-box API E2E tests for superadmin branches-overview (Rule 43 & Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/branches -> Assert Envelope & Safe Closure.
# MODULE: superadmin-branches-overview
# RULE: Rule 112 — Complete E2E isolation

import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/branches"


class TestSuperadminBranchesOverviewE2E:
    """Self-contained API E2E suite for branches management."""

    def test_unauthenticated_branches_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        assert res.json()["success"] is False

    def test_authenticated_branches_list_and_rag(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == 200
        assert res.json()["success"] is True
        rag = requests.get(f"{ENDPOINT}?page=1&limit=20&format=rag", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert rag.status_code == 200
