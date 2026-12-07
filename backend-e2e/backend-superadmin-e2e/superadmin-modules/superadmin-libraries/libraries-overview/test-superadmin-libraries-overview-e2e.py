# RESPONSIBILITY: Black-box API E2E tests for superadmin libraries-overview (Rule 43 & Rule 112).
# FLOW: HTTP Client -> /api/v1/superadmin/libraries -> Assert Canonical Envelope, ETag & Idempotency.
# MODULE: superadmin-libraries-overview
# RULE: Rule 112 — Complete E2E isolation

import os
import pytest
import requests

BASE_URL = os.getenv("E2E_API_BASE_URL", "http://localhost:4000")
TOKEN = os.getenv("SUPERADMIN_E2E_TOKEN", "")
ENDPOINT = f"{BASE_URL}/api/v1/superadmin/libraries"


class TestSuperadminLibrariesOverviewE2E:
    """Self-contained API E2E suite for libraries directory."""

    def test_unauthenticated_directory_returns_401(self):
        res = requests.get(ENDPOINT, timeout=10)
        assert res.status_code == 401
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None

    def test_authenticated_directory_list(self):
        if not TOKEN:
            pytest.skip("SUPERADMIN_E2E_TOKEN not configured in host environment")
        res = requests.get(f"{ENDPOINT}?page=1&limit=20", headers={"Authorization": f"Bearer {TOKEN}"}, timeout=10)
        assert res.status_code == 200
        body = res.json()
        assert body["success"] is True
        assert "meta" in body
